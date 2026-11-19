import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { FileSpreadsheet, Loader2, Milk, Plus, Printer, Search, SlidersHorizontal, Syringe, X } from 'lucide-react';
import { COW_SORT_FIELDS, formatNumber, sq, type CowSortField } from '@kopeja/shared';
import { CowIcon } from '@/components/icons';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { ListSkeleton } from '@/components/shared/ListSkeleton';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useDebounced } from '@/hooks/useDebounced';
import { usePageTitle } from '@/hooks/usePageTitle';
import { BulkVaccinationDialog } from '@/pages/health/BulkVaccinationDialog';
import { keys, useCowList, useLists } from '@/lib/queries';
import { MilkSections } from '@/pages/milk/MilkPage';
import { useDownload } from '@/pages/settings/downloadFile';
import { buildQuery } from '@/lib/api';
import { toast } from 'sonner';
import { CowFilters, type CowFilterValues } from './CowFilters';
import { CowCards, CowTable } from './CowListItems';
import { useCowSelection } from './useCowSelection';

const PAGE_SIZE = 20;

const SORT_OPTIONS = Object.entries(sq.cows.list.sortOptions).map(([value, label]) => ({ value, label }));

export default function CowsListPage() {
  usePageTitle(sq.cows.list.title);
  const [sp, setSp] = useSearchParams();
  const lists = useLists();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const selection = useCowSelection();
  const [vaccinateOpen, setVaccinateOpen] = useState(false);
  const excel = useDownload();

  const status = sp.get('status') ?? 'ACTIVE';
  const archive = status !== 'ACTIVE';
  const category = sp.get('category') ?? '';
  const sex = sp.get('sex') ?? '';
  const breed = sp.get('breed') ?? '';
  const locationId = sp.get('locationId') ?? '';
  const q = sp.get('q') ?? '';
  const sortParam = sp.get('sort') ?? 'earTag';
  const sort = (COW_SORT_FIELDS as readonly string[]).includes(sortParam) ? (sortParam as CowSortField) : 'earTag';
  const order = sp.get('order') === 'desc' ? 'desc' : 'asc';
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

  // Search box: typing is debounced before it reaches the URL / server.
  const [search, setSearch] = useState(q);
  const debouncedSearch = useDebounced(search, 300);
  const lastPushed = useRef(q);
  useEffect(() => {
    if (debouncedSearch !== lastPushed.current) {
      lastPushed.current = debouncedSearch;
      update({ q: debouncedSearch || undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);
  useEffect(() => {
    // URL changed from outside (e.g. "clear filters")
    if (q !== lastPushed.current) {
      lastPushed.current = q;
      setSearch(q);
    }
  }, [q]);

  const [filtersOpen, setFiltersOpen] = useState(false);

  const query = useCowList({
    q: q || undefined,
    category: category || undefined,
    sex: sex || undefined,
    breed: breed || undefined,
    locationId: locationId || undefined,
    status,
    sort,
    order,
    page,
    pageSize: PAGE_SIZE,
  });

  const filterValues: CowFilterValues = { category, sex, breed, locationId, status };
  const activeFilterCount = [category, sex, breed, locationId, status !== 'ACTIVE' && status !== 'ARCHIVE' ? status : '']
    .filter(Boolean).length;
  const hasAnyFilter = activeFilterCount > 0 || !!q || archive;

  function onFilterChange(patch: Partial<CowFilterValues>) {
    const mapped: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(patch)) mapped[k] = v || undefined;
    if (patch.status !== undefined && patch.status === 'ACTIVE') mapped.status = undefined;
    update(mapped);
  }

  function clearAll() {
    lastPushed.current = '';
    setSearch('');
    setSp({}, { replace: true });
  }

  /** Excel with exactly the animals the list shows (same search, filters and status). */
  async function exportExcel() {
    const url = `/api/reports/export.xlsx${buildQuery({
      sheets: 'animals',
      q: q || undefined,
      category: category || undefined,
      sex: sex || undefined,
      breed: breed || undefined,
      locationId: locationId || undefined,
      status,
    })}`;
    const result = await excel.run(url, 'kopeja-lopet.xlsx', sq.reports.listExport.failed);
    if (result) toast.success(sq.reports.listExport.success(result.fileName));
  }

  function toggleSort(field: CowSortField) {
    if (sort === field) update({ order: order === 'asc' ? 'desc' : 'asc' }, true);
    else update({ sort: field, order: 'asc' });
  }

  const data = query.data;
  const items = data?.items ?? [];

  return (
    <>
      <PageHeader
        title={sq.cows.list.title}
        description={
          data ? sq.cows.list.description(formatNumber(data.total), archive) : sq.cows.list.descriptionFallback
        }
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link to="/lopet/qumeshti/regjistro">
                <Milk /> {sq.milk.recordMilk}
              </Link>
            </Button>
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link to="/lopet/e-re">
                <Plus /> {sq.cows.list.addCow}
              </Link>
            </Button>
          </div>
        }
      />
      <MilkSections />

      {/* Aktive / Arkiva */}
      <div role="tablist" aria-label={sq.cows.list.tabs.label} className="mb-4 inline-flex rounded-2xl bg-muted p-1">
        {[
          { id: 'ACTIVE', label: sq.cows.list.tabs.active },
          { id: 'ARCHIVE', label: sq.cows.list.tabs.archive },
        ].map((t) => {
          const selected = t.id === 'ACTIVE' ? !archive : archive;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={selected}
              type="button"
              onClick={() => update({ status: t.id === 'ACTIVE' ? undefined : 'ARCHIVE' })}
              className={`min-h-10 min-w-28 rounded-xl px-5 text-sm font-semibold transition-all ${
                selected ? 'bg-card text-forest-800 shadow-soft' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Search + filters */}
      <div className="mb-5 space-y-3 rounded-3xl border bg-card p-3 shadow-soft sm:p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              inputMode="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={sq.cows.list.search.placeholder}
              aria-label={sq.cows.list.search.label}
              className="pr-10 pl-11"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label={sq.cows.list.search.clear}
                className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <Button variant="outline" className="relative lg:hidden" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal /> {sq.cows.list.filtersButton}
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-forest-700 text-[0.7rem] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>

        <div className="hidden lg:block">
          <CowFilters values={filterValues} lists={lists.data} archive={archive} onChange={onFilterChange} layout="row" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">{sq.cows.list.sortBy}</span>
            <Select
              value={`${sort}:${order}`}
              onValueChange={(v) => {
                const [s, o] = v.split(':');
                update({ sort: s === 'earTag' ? undefined : s, order: o === 'asc' ? undefined : o });
              }}
            >
              <SelectTrigger size="sm" className="min-w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={exportExcel} disabled={excel.busy} title={sq.reports.listExport.hint}>
              {excel.busy ? <Loader2 className="animate-spin" /> : <FileSpreadsheet />}
              {excel.busy ? sq.reports.listExport.busy : sq.reports.listExport.button}
            </Button>
            {hasAnyFilter && (
              <Button variant="ghost" size="sm" onClick={clearAll}>
                <X /> {sq.cows.list.clearFilters}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {query.isPending ? (
        <ListSkeleton rows={6} />
      ) : query.isError ? (
        <ErrorState message={sq.cows.list.loadError} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        hasAnyFilter ? (
          <EmptyState
            icon={Search}
            title={archive && !q ? sq.cows.list.empty.archiveTitle : sq.cows.list.empty.noResultsTitle}
            description={
              archive && !q ? sq.cows.list.empty.archiveDescription : sq.cows.list.empty.noResultsDescription
            }
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="outline" onClick={clearAll}>
                  {sq.cows.list.clearFilters}
                </Button>
                {!archive && q && (
                  <Button variant="secondary" onClick={() => update({ status: 'ARCHIVE' })}>
                    {sq.cows.list.empty.searchArchive}
                  </Button>
                )}
              </div>
            }
          />
        ) : (
          <EmptyState
            icon={CowIcon}
            title={sq.cows.list.empty.noneTitle}
            description={sq.cows.list.empty.noneDescription}
            action={
              <Button asChild size="lg">
                <Link to="/lopet/e-re">
                  <Plus /> {sq.cows.list.addFirstCow}
                </Link>
              </Button>
            }
          />
        )
      ) : (
        <div className={query.isFetching ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <CowTable items={items} sort={sort} order={order} onSort={toggleSort} selection={selection} />
          <CowCards items={items} selection={selection} />
          {data && (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              pageSize={data.pageSize}
              noun={sq.cows.list.noun}
              onPageChange={(p) => {
                update({ page: p === 1 ? undefined : String(p) }, true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </div>
      )}

      {/* Bulk actions for the selected (active) cows */}
      {selection.count > 0 && (
        <div
          role="region"
          aria-label={sq.cows.list.bulk.region}
          className="sticky bottom-20 z-30 mt-5 flex flex-wrap items-center gap-2 rounded-3xl border border-forest-200 bg-card/95 p-3 shadow-lift backdrop-blur lg:bottom-4"
        >
          <p className="mr-auto px-2 text-sm font-semibold text-forest-900">
            {selection.count === 1 ? sq.cows.list.bulk.selectedOne : sq.cows.list.bulk.selectedMany(formatNumber(selection.count))}
          </p>
          <Button className="flex-1 sm:flex-none" onClick={() => setVaccinateOpen(true)}>
            <Syringe /> {sq.cows.list.bulk.vaccinate}
          </Button>
          <Button
            variant="outline"
            className="flex-1 sm:flex-none"
            onClick={() => navigate(`/printo-etiketat?cows=${selection.ids.join(',')}`)}
          >
            <Printer /> {sq.cows.list.bulk.printLabels}
          </Button>
          <Button variant="ghost" onClick={selection.clear}>
            {sq.cows.list.bulk.clear}
          </Button>
        </div>
      )}

      <BulkVaccinationDialog
        open={vaccinateOpen}
        onOpenChange={setVaccinateOpen}
        cowIds={selection.ids}
        onDone={() => {
          selection.clear();
          void qc.invalidateQueries({ queryKey: keys.cows });
        }}
      />

      {/* Mobile filter sheet */}
      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>{sq.cows.list.sheet.title}</SheetTitle>
            <SheetDescription>{sq.cows.list.sheet.description}</SheetDescription>
          </SheetHeader>
          <div className="px-4">
            <CowFilters values={filterValues} lists={lists.data} archive={archive} onChange={onFilterChange} layout="stack" />
          </div>
          <SheetFooter className="flex-row gap-2">
            <Button variant="outline" className="flex-1" onClick={clearAll}>
              {sq.cows.list.sheet.clear}
            </Button>
            <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
              {sq.cows.list.sheet.show(data ? formatNumber(data.total) : undefined)}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
