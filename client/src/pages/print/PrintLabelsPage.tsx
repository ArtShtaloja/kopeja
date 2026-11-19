import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, CircleAlert, Loader2, Printer, QrCode, Search } from 'lucide-react';
import {
  CATEGORY_LABELS,
  COW_CATEGORIES,
  FLOCK_STATUS_LABELS,
  STATUS_LABELS,
  sq,
  type CowCategory,
} from '@kopeja/shared';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { PageHeader } from '@/components/shared/PageHeader';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useAuth } from '@/lib/auth';
import { useAppConfig, useLists } from '@/lib/queries';
import { LabelSheet, itemQrUrl, printCss, type PrintItem } from './LabelSheet';
import { SelectionList, type PickRow } from './SelectionList';
import { LAYOUTS, LAYOUT_ORDER, perPage, type LayoutId } from './labelLayouts';
import { isActiveCow, isActiveFlock, usePrintCows, usePrintFlocks } from './usePrintAnimals';

const ALL = '__all__';
type Tab = 'cows' | 'flocks';

function parseIds(value: string | null): number[] {
  if (!value) return [];
  return [...new Set(value.split(',').map((s) => Number(s.trim())).filter((n) => Number.isInteger(n) && n > 0))];
}

export default function PrintLabelsPage() {
  usePageTitle(sq.print.title);
  const [sp] = useSearchParams();
  const { user } = useAuth();
  const lists = useLists();
  const config = useAppConfig();
  const cowsQuery = usePrintCows();
  const flocksQuery = usePrintFlocks();

  const [tab, setTab] = useState<Tab>(sp.has('flocks') && !sp.has('cows') ? 'flocks' : 'cows');
  const [layoutId, setLayoutId] = useState<LayoutId>('l24');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [cowSel, setCowSel] = useState<Set<number>>(() => new Set());
  const [flockSel, setFlockSel] = useState<Set<number>>(() => new Set());

  const [search, setSearch] = useState('');
  const [locationId, setLocationId] = useState(ALL);
  const [category, setCategory] = useState(ALL);

  const allCows = cowsQuery.data;
  const allFlocks = flocksQuery.data;

  // ---- initial selection: the ?cows= / ?flocks= ids, otherwise every ACTIVE animal
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current || !allCows || !allFlocks) return;
    initialized.current = true;
    const activeCows = new Set(allCows.filter(isActiveCow).map((c) => c.id));
    const activeFlocks = new Set(allFlocks.filter(isActiveFlock).map((f) => f.id));
    if (sp.has('cows') || sp.has('flocks')) {
      setCowSel(new Set(parseIds(sp.get('cows')).filter((id) => activeCows.has(id))));
      setFlockSel(new Set(parseIds(sp.get('flocks')).filter((id) => activeFlocks.has(id))));
    } else {
      setCowSel(activeCows);
      setFlockSel(activeFlocks);
    }
  }, [allCows, allFlocks, sp]);

  // Switching "inactive animals" off removes them from the selection again.
  useEffect(() => {
    if (includeInactive) return;
    if (allCows) setCowSel((prev) => new Set([...prev].filter((id) => allCows.some((c) => c.id === id && isActiveCow(c)))));
    if (allFlocks) setFlockSel((prev) => new Set([...prev].filter((id) => allFlocks.some((f) => f.id === id && isActiveFlock(f)))));
  }, [includeInactive, allCows, allFlocks]);

  // ---- what can be chosen
  const visibleCows = useMemo(() => (allCows ?? []).filter((c) => includeInactive || isActiveCow(c)), [allCows, includeInactive]);
  const visibleFlocks = useMemo(() => (allFlocks ?? []).filter((f) => includeInactive || isActiveFlock(f)), [allFlocks, includeInactive]);

  const locationName = useMemo(() => lists.data?.locations.find((l) => String(l.id) === locationId)?.name ?? null, [lists.data, locationId]);

  const filteredCows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleCows.filter(
      (c) =>
        (!q || c.earTag.toLowerCase().includes(q) || (c.name ?? '').toLowerCase().includes(q)) &&
        (locationId === ALL || c.locationName === locationName) &&
        (category === ALL || c.category === category),
    );
  }, [visibleCows, search, locationId, locationName, category]);

  const filteredFlocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleFlocks.filter(
      (f) => (!q || f.name.toLowerCase().includes(q) || (f.breed ?? '').toLowerCase().includes(q)) && (locationId === ALL || String(f.locationId) === locationId),
    );
  }, [visibleFlocks, search, locationId]);

  const cowRows: PickRow[] = useMemo(
    () =>
      filteredCows.map((c) => ({
        id: c.id,
        primary: c.earTag,
        mono: true,
        secondary: [c.name, CATEGORY_LABELS[c.category], c.locationName].filter(Boolean).join(' · '),
        inactiveLabel: isActiveCow(c) ? null : STATUS_LABELS[c.status],
      })),
    [filteredCows],
  );
  const flockRows: PickRow[] = useMemo(
    () =>
      filteredFlocks.map((f) => ({
        id: f.id,
        primary: f.name,
        secondary: [`${f.currentCount} pula`, f.breed, f.locationName].filter(Boolean).join(' · '),
        inactiveLabel: isActiveFlock(f) ? null : f.status === 'ARCHIVED' ? FLOCK_STATUS_LABELS.ARCHIVED : 'Pa pula',
      })),
    [filteredFlocks],
  );

  // ---- selection actions
  const toggle = useCallback(
    (id: number) => {
      const setter = tab === 'cows' ? setCowSel : setFlockSel;
      setter((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [tab],
  );
  const selectFiltered = () => {
    const ids = (tab === 'cows' ? filteredCows : filteredFlocks).map((a) => a.id);
    (tab === 'cows' ? setCowSel : setFlockSel)((prev) => new Set([...prev, ...ids]));
  };
  const clearTab = () => (tab === 'cows' ? setCowSel(new Set()) : setFlockSel(new Set()));

  // ---- the sheet: selected cows first, then selected flocks (in list order)
  const layout = LAYOUTS[layoutId];
  const items: PrintItem[] = useMemo(() => {
    const cows = visibleCows
      .filter((c) => cowSel.has(c.id))
      .map<PrintItem>((c) => ({ key: `c${c.id}`, kind: 'cow', id: c.id, title: c.earTag, subtitle: c.name, temporary: c.earTagIsTemporary }));
    const flocks = visibleFlocks
      .filter((f) => flockSel.has(f.id))
      .map<PrintItem>((f) => ({ key: `f${f.id}`, kind: 'flock', id: f.id, title: f.name, subtitle: sq.print.label.flock, temporary: false }));
    return [...cows, ...flocks];
  }, [visibleCows, visibleFlocks, cowSel, flockSel]);

  // ---- wait for every QR image before printing
  const loaded = useRef(new Set<string>());
  const failed = useRef(new Set<string>());
  const [, setTick] = useState(0);
  const raf = useRef(0);
  const bump = useCallback(() => {
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      setTick((t) => t + 1);
    });
  }, []);
  const onLoad = useCallback(
    (url: string) => {
      if (loaded.current.has(url)) return;
      loaded.current.add(url);
      bump();
    },
    [bump],
  );
  const onError = useCallback(
    (url: string) => {
      failed.current.add(url);
      loaded.current.add(url);
      bump();
    },
    [bump],
  );
  const urls = useMemo(() => items.map((i) => itemQrUrl(i, layout)), [items, layout]);
  const doneCount = urls.reduce((n, u) => n + (loaded.current.has(u) ? 1 : 0), 0);
  const failedCount = urls.reduce((n, u) => n + (failed.current.has(u) ? 1 : 0), 0);
  const ready = urls.length > 0 && doneCount >= urls.length;

  const pages = Math.max(1, Math.ceil(items.length / perPage(layout)));
  const localhostWarning = config.data?.qrPointsToLocalhost;
  const loading = cowsQuery.isPending || flocksQuery.isPending;
  const loadError = cowsQuery.isError || flocksQuery.isError;

  const tabNoun = tab === 'cows' ? sq.print.list.cowsNoun : sq.print.list.flocksNoun;
  const filteredCount = tab === 'cows' ? filteredCows.length : filteredFlocks.length;
  const selectedInTab = tab === 'cows' ? cowSel.size : flockSel.size;

  return (
    <>
      <style>{printCss(layout)}</style>

      <div>
        <div className="print:hidden">
          <PageHeader
            title={sq.print.title}
            description={sq.print.description}
            actions={
              <Button size="lg" onClick={() => window.print()} disabled={!ready} className="w-full sm:w-auto">
                {items.length > 0 && !ready ? <Loader2 className="animate-spin" /> : <Printer />}
                {items.length > 0 && !ready ? sq.print.loadingCodes(doneCount, urls.length) : sq.print.printButton}
              </Button>
            }
          />
          <Link to="/lopet" className="-mt-3 mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ChevronLeft className="size-4" />
            {sq.print.backToCows}
          </Link>

          {localhostWarning && (
            <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-600" />
              <div className="text-sm">
                <p className="font-bold">{sq.print.localhostWarning.title}</p>
                <p className="mt-0.5">{sq.print.localhostWarning.body(config.data?.appUrl ?? '')}</p>
              </div>
            </div>
          )}
        </div>

        {loadError ? (
          <ErrorState
            message={sq.print.list.loadError}
            onRetry={() => {
              void cowsQuery.refetch();
              void flocksQuery.refetch();
            }}
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] print:block">
            {/* ---- choose animals + layout (not printed) */}
            <div className="space-y-5 print:hidden">
              <section className="rounded-3xl border bg-card p-4 shadow-soft sm:p-5">
                <h2 className="mb-3 font-heading text-lg font-semibold text-forest-900">{sq.print.list.title}</h2>
                <SegmentedChoice<Tab>
                  aria-label={sq.print.tabs.aria}
                  value={tab}
                  onChange={(t) => {
                    setTab(t);
                    setSearch('');
                    setLocationId(ALL);
                    setCategory(ALL);
                  }}
                  options={[
                    { value: 'cows', label: sq.print.tabLabel(sq.print.tabs.cows, cowSel.size, visibleCows.length) },
                    { value: 'flocks', label: sq.print.tabLabel(sq.print.tabs.flocks, flockSel.size, visibleFlocks.length) },
                  ]}
                />

                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl bg-muted/50 p-3">
                  <Switch checked={includeInactive} onCheckedChange={setIncludeInactive} className="mt-0.5" />
                  <span>
                    <span className="block text-sm font-semibold">{sq.print.includeInactive}</span>
                    <span className="block text-xs text-muted-foreground">{sq.print.includeInactiveHint}</span>
                  </span>
                </label>

                <div className="mt-4 space-y-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={tab === 'cows' ? sq.print.list.searchCows : sq.print.list.searchFlocks}
                      aria-label={tab === 'cows' ? sq.print.list.searchCows : sq.print.list.searchFlocks}
                      className="pl-11"
                    />
                  </div>
                  <div className={`grid gap-2.5 ${tab === 'cows' ? 'sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2' : ''}`}>
                    <Select value={locationId} onValueChange={setLocationId}>
                      <SelectTrigger className="w-full" aria-label={sq.print.list.allLocations}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL}>{sq.print.list.allLocations}</SelectItem>
                        {(lists.data?.locations ?? []).map((l) => (
                          <SelectItem key={l.id} value={String(l.id)}>
                            {l.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {tab === 'cows' && (
                      <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger className="w-full" aria-label={sq.print.list.allCategories}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={ALL}>{sq.print.list.allCategories}</SelectItem>
                          {COW_CATEGORIES.map((c: CowCategory) => (
                            <SelectItem key={c} value={c}>
                              {CATEGORY_LABELS[c]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={selectFiltered} disabled={filteredCount === 0}>
                    {sq.print.list.selectFiltered}
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={clearTab} disabled={selectedInTab === 0}>
                    {sq.print.list.clearAll}
                  </Button>
                  <span className="ml-auto text-sm font-semibold text-forest-800" aria-live="polite">
                    {sq.print.list.selectedCount(selectedInTab, tabNoun)}
                  </span>
                </div>

                <div className="mt-3">
                  {loading ? (
                    <div className="space-y-2" aria-busy="true" aria-label={sq.print.list.loading}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Skeleton key={i} className="h-12 rounded-xl" />
                      ))}
                    </div>
                  ) : (tab === 'cows' ? visibleCows.length : visibleFlocks.length) === 0 ? (
                    <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
                      {tab === 'cows' ? sq.print.list.noCows : sq.print.list.noFlocks}
                    </p>
                  ) : (
                    <SelectionList
                      rows={tab === 'cows' ? cowRows : flockRows}
                      selected={tab === 'cows' ? cowSel : flockSel}
                      onToggle={toggle}
                      resetKey={`${tab}|${search}|${locationId}|${category}|${includeInactive}`}
                    />
                  )}
                </div>
              </section>

              <section className="rounded-3xl border bg-card p-4 shadow-soft sm:p-5">
                <h2 className="mb-3 font-heading text-lg font-semibold text-forest-900">{sq.print.layout.title}</h2>
                <SegmentedChoice<LayoutId>
                  aria-label={sq.print.layout.aria}
                  columns="grid-cols-1"
                  value={layoutId}
                  onChange={setLayoutId}
                  options={LAYOUT_ORDER.map((id) => ({ value: id, label: `${LAYOUTS[id].label} · ${sq.print.layout.size(LAYOUTS[id].w, LAYOUTS[id].h)}` }))}
                />
                {layout.compact && <p className="mt-2 text-xs text-muted-foreground">{sq.print.layout.smallNote}</p>}
                <p className="mt-3 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">{sq.print.layout.hint}</p>
              </section>
            </div>

            {/* ---- preview (the part that is printed) */}
            <section aria-label={sq.print.summary.title} className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
                <h2 className="font-heading text-lg font-semibold text-forest-900">{sq.print.summary.title}</h2>
                {items.length > 0 && (
                  <p className="text-sm text-muted-foreground" data-testid="label-summary">
                    {sq.print.summary.labels(items.length)} · {sq.print.summary.pages(pages)}
                  </p>
                )}
              </div>
              {items.length > 300 && <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950 print:hidden">{sq.print.summary.big(items.length)}</p>}
              {failedCount > 0 && (
                <p role="alert" className="mb-3 rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive print:hidden">
                  {sq.print.failedCodes(failedCount)}
                </p>
              )}
              {items.length === 0 ? (
                <EmptyState icon={QrCode} title={sq.print.empty.title} description={sq.print.empty.body} />
              ) : (
                <div className="kp-sheet-area rounded-3xl bg-muted p-3 sm:p-4">
                  <LabelSheet items={items} layout={layout} farmName={user?.farmName ?? ''} onLoad={onLoad} onError={onError} />
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </>
  );
}
