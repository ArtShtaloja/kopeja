import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HeartPulse, Plus, Search, SlidersHorizontal, Syringe, X } from 'lucide-react';
import {
  HEALTH_KINDS,
  isValidIsoDate,
  sq,
  type HealthKind,
  type HealthRecordDTO,
  type DueVaccineDTO,
} from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { FormField } from '@/components/shared/FormField';
import { ListSkeleton } from '@/components/shared/ListSkeleton';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDebounced } from '@/hooks/useDebounced';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useHealthRecords, useHealthVets, useVaccineTemplates } from '@/lib/queries';
import { AnimalPicker } from './AnimalPicker';
import { BulkVaccinationDialog } from './BulkVaccinationDialog';
import { HealthRecordCard } from './HealthRecordCard';
import { HealthRecordDialog, type HealthRecordDialogProps } from './HealthRecordDialog';
import { HealthSummarySections } from './HealthSummarySections';
import { speciesOf, type AnimalTarget } from './healthUtils';

const t = sq.health;
const ALL = '__all__';
const PAGE_SIZE = 20;

/** A date filter that keeps what the user is typing and only reaches the URL once it is a valid date. */
function useDateFilter(urlValue: string, push: (iso: string) => void) {
  const [local, setLocal] = useState(urlValue);
  const lastPushed = useRef(urlValue);
  useEffect(() => {
    // changed from outside (e.g. "clear filters")
    if (urlValue !== lastPushed.current) {
      lastPushed.current = urlValue;
      setLocal(urlValue);
    }
  }, [urlValue]);
  return [
    local,
    (v: string) => {
      setLocal(v);
      if (v === '' || isValidIsoDate(v)) {
        lastPushed.current = v;
        push(v);
      }
    },
  ] as const;
}

export default function HealthPage() {
  usePageTitle(t.page.title);
  const [sp, setSp] = useSearchParams();
  const templates = useVaccineTemplates();
  const vets = useHealthVets();

  const q = sp.get('q') ?? '';
  const kind = (HEALTH_KINDS as readonly string[]).includes(sp.get('kind') ?? '') ? (sp.get('kind') as HealthKind) : '';
  const animalType = sp.get('animal') === 'cow' || sp.get('animal') === 'flock' ? (sp.get('animal') as 'cow' | 'flock') : '';
  const cowId = sp.get('cowId') ?? '';
  const flockId = sp.get('flockId') ?? '';
  const animalLabel = sp.get('al') ?? '';
  const vet = sp.get('vet') ?? '';
  const from = sp.get('from') ?? '';
  const to = sp.get('to') ?? '';
  const page = Math.max(1, Number(sp.get('page')) || 1);

  function update(patch: Record<string, string | undefined>, keepPage = false) {
    setSp(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        if (!keepPage) next.delete('page');
        return next;
      },
      { replace: true },
    );
  }

  const [fromLocal, setFromLocal] = useDateFilter(from, (v) => update({ from: v || undefined }));
  const [toLocal, setToLocal] = useDateFilter(to, (v) => update({ to: v || undefined }));

  // Search box: debounced before it reaches the URL / server
  const [search, setSearch] = useState(q);
  const debouncedSearch = useDebounced(search, 300);
  const lastQ = useRef(q);
  useEffect(() => {
    if (debouncedSearch !== lastQ.current) {
      lastQ.current = debouncedSearch;
      update({ q: debouncedSearch || undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);
  useEffect(() => {
    if (q !== lastQ.current) {
      lastQ.current = q;
      setSearch(q);
    }
  }, [q]);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters = [kind, animalType, cowId, flockId, vet, from, to].filter(Boolean).length;
  const hasFilters = activeFilters > 0 || !!q;

  const query = useHealthRecords({
    q: q || undefined,
    kind: kind || undefined,
    animal: animalType || undefined,
    cowId: cowId || undefined,
    flockId: flockId || undefined,
    vet: vet || undefined,
    from: from || undefined,
    to: to || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  // dialogs
  const [dialog, setDialog] = useState<Omit<HealthRecordDialogProps, 'onOpenChange'> & { open: boolean }>({ open: false });
  const [bulkOpen, setBulkOpen] = useState(false);

  function registerFromRow(row: DueVaccineDTO) {
    const animal: AnimalTarget = { kind: row.animal.kind, id: row.animal.id, label: row.animal.label };
    const species = speciesOf(animal.kind);
    const match = (templates.data ?? []).find(
      (x) => x.species === species && x.name.trim().toLowerCase() === row.vaccineName.trim().toLowerCase(),
    );
    setDialog({
      open: true,
      kind: 'VACCINATION',
      animal,
      prefill: { vaccineName: row.vaccineName, vaccineTemplateId: match?.id ?? null },
    });
  }

  function clearAll() {
    lastQ.current = '';
    setSearch('');
    setFromLocal('');
    setToLocal('');
    setSp({}, { replace: true });
  }

  const items = query.data?.items ?? [];
  const pickerValue: AnimalTarget | null = useMemo(() => {
    if (animalType === 'cow' && cowId) return { kind: 'cow', id: Number(cowId), label: animalLabel || `#${cowId}` };
    if (animalType === 'flock' && flockId) return { kind: 'flock', id: Number(flockId), label: animalLabel || `#${flockId}` };
    return null;
  }, [animalType, cowId, flockId, animalLabel]);

  return (
    <>
      <PageHeader
        title={t.page.title}
        description={t.page.description}
        actions={
          <>
            <Button size="lg" onClick={() => setDialog({ open: true })}>
              <Plus /> {t.addRecord}
            </Button>
            <Button size="lg" variant="outline" onClick={() => setBulkOpen(true)}>
              <Syringe /> {t.bulkVaccination}
            </Button>
          </>
        }
      />

      <HealthSummarySections onRegister={registerFromRow} />

      <h2 className="mt-8 mb-3 font-heading text-xl font-semibold text-forest-900">{t.page.allRecords}</h2>

      <div className="mb-5 space-y-3 rounded-3xl border bg-card p-3 shadow-soft sm:p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              inputMode="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.page.searchPlaceholder}
              aria-label={t.page.searchPlaceholder}
              className="pr-10 pl-11"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Pastro kërkimin"
                className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <Button variant="outline" className="relative lg:hidden" onClick={() => setFiltersOpen((v) => !v)} aria-expanded={filtersOpen}>
            <SlidersHorizontal /> {t.page.filters}
            {activeFilters > 0 && (
              <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-forest-700 text-[0.7rem] font-bold text-white">
                {activeFilters}
              </span>
            )}
          </Button>
        </div>

        <div className={`${filtersOpen ? 'grid' : 'hidden'} gap-4 sm:grid-cols-2 lg:grid lg:grid-cols-4`}>
          <FormField label={t.page.from} htmlFor="hf-from">
            <DateInput id="hf-from" value={fromLocal} onChange={setFromLocal} />
          </FormField>
          <FormField label={t.page.to} htmlFor="hf-to">
            <DateInput id="hf-to" value={toLocal} onChange={setToLocal} />
          </FormField>
          <FormField label={t.page.type} htmlFor="hf-kind">
            <Select value={kind || ALL} onValueChange={(v) => update({ kind: v === ALL ? undefined : v })}>
              <SelectTrigger id="hf-kind" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t.allKinds}</SelectItem>
                {HEALTH_KINDS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {t.kind[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label={t.page.vet} htmlFor="hf-vet">
            <Select value={vet || ALL} onValueChange={(v) => update({ vet: v === ALL ? undefined : v })}>
              <SelectTrigger id="hf-vet" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t.page.allVets}</SelectItem>
                {(vets.data ?? []).map((v) => (
                  <SelectItem key={v} value={v}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <div className="space-y-2 sm:col-span-2">
            <FormField label={t.page.animalType}>
              <SegmentedChoice
                aria-label={t.page.animalType}
                columns="grid-cols-3"
                value={animalType || 'all'}
                onChange={(v) => update({ animal: v === 'all' ? undefined : v, cowId: undefined, flockId: undefined, al: undefined })}
                options={[
                  { value: 'all', label: t.allAnimals },
                  { value: 'cow', label: t.cow },
                  { value: 'flock', label: t.flock },
                ]}
              />
            </FormField>
            {animalType && (
              <AnimalPicker
                kind={animalType}
                value={pickerValue}
                clearable
                ariaLabel={t.animal}
                onChange={(a) =>
                  update({
                    cowId: a?.kind === 'cow' ? String(a.id) : undefined,
                    flockId: a?.kind === 'flock' ? String(a.id) : undefined,
                    al: a?.label,
                  })
                }
              />
            )}
          </div>
        </div>

        {hasFilters && (
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={clearAll}>
              <X /> {t.page.clearFilters}
            </Button>
          </div>
        )}
      </div>

      {query.isPending ? (
        <ListSkeleton rows={4} />
      ) : query.isError ? (
        <ErrorState message={t.page.listError} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={Search}
            title={t.page.noResultsTitle}
            description={t.page.noResultsDescription}
            action={
              <Button variant="outline" onClick={clearAll}>
                {t.page.clearFilters}
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={HeartPulse}
            title={t.page.emptyTitle}
            description={t.page.emptyDescription}
            action={
              <Button size="lg" onClick={() => setDialog({ open: true })}>
                <Plus /> {t.addRecord}
              </Button>
            }
          />
        )
      ) : (
        <div className={`space-y-3 ${query.isFetching ? 'opacity-60 transition-opacity' : 'transition-opacity'}`}>
          {items.map((r: HealthRecordDTO) => (
            <HealthRecordCard
              key={r.id}
              record={r}
              showAnimal
              onEdit={(rec) => setDialog({ open: true, record: rec, kind: rec.kind })}
            />
          ))}
          {query.data && (
            <Pagination
              page={query.data.page}
              totalPages={query.data.totalPages}
              total={query.data.total}
              pageSize={query.data.pageSize}
              noun={t.page.noun}
              onPageChange={(p) => {
                update({ page: p === 1 ? undefined : String(p) }, true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </div>
      )}

      <HealthRecordDialog {...dialog} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
      <BulkVaccinationDialog open={bulkOpen} onOpenChange={setBulkOpen} cowIds={[]} />
    </>
  );
}
