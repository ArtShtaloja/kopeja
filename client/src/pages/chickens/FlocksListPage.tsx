import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bird, Egg, Plus, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import {
  FLOCK_PURPOSES,
  FLOCK_PURPOSE_LABELS,
  FLOCK_SORT_FIELDS,
  sq,
  type FlockSortField,
} from '@kopeja/shared';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { ListSkeleton } from '@/components/shared/ListSkeleton';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDebounced } from '@/hooks/useDebounced';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useFlockList, useLists } from '@/lib/queries';
import { EggSections } from '@/pages/eggs/EggsPage';
import { FlockCards, FlockTable } from './FlockListViews';
import { FLOCK_SORT_OPTIONS, FLOCK_STATUS_OPTIONS } from './flockUtils';

const PAGE_SIZE = 12;
const ALL = 'all';

function FilterSelect({
  label,
  value,
  onChange,
  allLabel,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allLabel?: string;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? '' : v)}>
      <SelectTrigger aria-label={label} className="w-full">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {allLabel && <SelectItem value={ALL}>{allLabel}</SelectItem>}
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function FlocksListPage() {
  usePageTitle(sq.flocks.list.title);
  const [sp, setSp] = useSearchParams();
  const lists = useLists();

  // ---- state lives in the URL, so going back from a flock keeps the filters and page
  const q = sp.get('q') ?? '';
  const breed = sp.get('breed') ?? '';
  const rawPurpose = sp.get('purpose') ?? '';
  const purpose = (FLOCK_PURPOSES as readonly string[]).includes(rawPurpose) ? rawPurpose : '';
  const locationId = /^\d+$/.test(sp.get('locationId') ?? '') ? sp.get('locationId')! : '';
  const rawStatus = sp.get('status') ?? 'ACTIVE';
  const status = FLOCK_STATUS_OPTIONS.some((s) => s.value === rawStatus) ? rawStatus : 'ACTIVE';
  const rawSort = sp.get('sort') ?? 'name';
  const sort = ((FLOCK_SORT_FIELDS as readonly string[]).includes(rawSort) ? rawSort : 'name') as FlockSortField;
  const order = sp.get('order') === 'desc' ? 'desc' : 'asc';
  const page = Math.max(1, Number.parseInt(sp.get('page') ?? '1', 10) || 1);

  function update(changes: Record<string, string | null>, keepPage = false) {
    const next = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    if (!keepPage) next.delete('page');
    setSp(next, { replace: true });
  }

  // search box: typed locally, pushed to the URL after a short pause
  const [search, setSearch] = useState(q);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced.trim() !== q) update({ q: debounced.trim() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  useEffect(() => {
    setSearch(q);
  }, [q]);

  const [filtersOpen, setFiltersOpen] = useState(false);

  const query = useFlockList({
    q: q || undefined,
    breed: breed || undefined,
    purpose: purpose || undefined,
    locationId: locationId || undefined,
    status,
    sort,
    order,
    page,
    pageSize: PAGE_SIZE,
  });

  const activeFilters = [breed, purpose, locationId, status !== 'ACTIVE' ? status : ''].filter(Boolean).length;
  const hasAnyFilter = activeFilters > 0 || q !== '';

  function clearAll() {
    setSearch('');
    setSp(new URLSearchParams(), { replace: true });
  }

  function toggleSort(field: FlockSortField) {
    if (sort === field) update({ order: order === 'asc' ? 'desc' : 'asc' }, true);
    else update({ sort: field, order: field === 'name' ? 'asc' : 'desc' });
  }

  const data = query.data;
  const isStale = query.isPlaceholderData;

  return (
    <>
      <PageHeader
        title={sq.flocks.list.title}
        description={sq.flocks.list.description}
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link to="/pulat/vezet/regjistro">
                <Egg /> {sq.eggs.recordEggs}
              </Link>
            </Button>
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link to="/pulat/e-re">
                <Plus /> {sq.flocks.list.addFlock}
              </Link>
            </Button>
          </div>
        }
      />
      <EggSections />

      <div className="mb-5 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={sq.flocks.list.search.placeholder}
              aria-label={sq.flocks.list.search.label}
              className="pl-11"
            />
          </div>
          <Button
            variant="outline"
            className="relative md:hidden"
            aria-expanded={filtersOpen}
            aria-controls="flock-filters"
            onClick={() => setFiltersOpen((o) => !o)}
          >
            <SlidersHorizontal /> {sq.flocks.list.filtersButton}
            {activeFilters > 0 && (
              <span className="ml-0.5 grid size-5 place-items-center rounded-full bg-forest-700 text-xs font-bold text-cream-100">
                {activeFilters}
              </span>
            )}
          </Button>
        </div>

        <div
          id="flock-filters"
          className={`${filtersOpen ? 'grid' : 'hidden'} grid-cols-1 gap-2 min-[420px]:grid-cols-2 md:grid md:grid-cols-5`}
        >
          <FilterSelect
            label={sq.flocks.list.filterLabels.breed}
            value={breed}
            onChange={(v) => update({ breed: v })}
            allLabel={sq.flocks.list.all.breeds}
            options={(lists.data?.chickenBreeds ?? []).map((b) => ({ value: b, label: b }))}
          />
          <FilterSelect
            label={sq.flocks.list.filterLabels.purpose}
            value={purpose}
            onChange={(v) => update({ purpose: v })}
            allLabel={sq.flocks.list.all.purposes}
            options={FLOCK_PURPOSES.map((p) => ({ value: p, label: FLOCK_PURPOSE_LABELS[p] }))}
          />
          <FilterSelect
            label={sq.flocks.list.filterLabels.location}
            value={locationId}
            onChange={(v) => update({ locationId: v })}
            allLabel={sq.flocks.list.all.locations}
            options={(lists.data?.locations ?? []).map((l) => ({ value: String(l.id), label: l.name }))}
          />
          <FilterSelect
            label={sq.flocks.list.filterLabels.status}
            value={status}
            onChange={(v) => update({ status: v === 'ACTIVE' ? '' : v })}
            options={[...FLOCK_STATUS_OPTIONS]}
          />
          <FilterSelect
            label={sq.flocks.list.filterLabels.sort}
            value={`${sort}:${order}`}
            onChange={(v) => {
              const opt = FLOCK_SORT_OPTIONS.find((o) => o.value === v);
              if (opt) update({ sort: opt.sort === 'name' && opt.order === 'asc' ? '' : opt.sort, order: opt.order === 'asc' ? '' : opt.order });
            }}
            options={FLOCK_SORT_OPTIONS}
          />
        </div>

        {hasAnyFilter && (
          <Button variant="ghost" size="sm" onClick={clearAll} className="text-muted-foreground">
            <X /> {sq.flocks.list.clearFilters}
          </Button>
        )}
      </div>

      {query.isPending ? (
        <ListSkeleton rows={5} />
      ) : query.isError ? (
        <ErrorState message={sq.flocks.list.loadError} onRetry={() => void query.refetch()} />
      ) : data && data.total === 0 ? (
        hasAnyFilter ? (
          <EmptyState
            icon={SearchX}
            title={sq.flocks.list.empty.noResultsTitle}
            description={sq.flocks.list.empty.noResultsDescription}
            action={
              <Button variant="outline" onClick={clearAll}>
                {sq.flocks.list.clearFilters}
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Bird}
            title={sq.flocks.list.empty.noneTitle}
            description={sq.flocks.list.empty.noneDescription}
            action={
              <Button asChild size="lg">
                <Link to="/pulat/e-re">
                  <Plus /> {sq.flocks.list.addFlock}
                </Link>
              </Button>
            }
          />
        )
      ) : data ? (
        <div className={`transition-opacity ${isStale ? 'opacity-60' : ''}`} aria-busy={isStale}>
          <FlockCards items={data.items} />
          <FlockTable items={data.items} sort={sort} order={order} onSort={toggleSort} />
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            pageSize={data.pageSize}
            noun={sq.flocks.list.noun}
            onPageChange={(p) => {
              update({ page: p === 1 ? '' : String(p) }, true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      ) : null}
    </>
  );
}
