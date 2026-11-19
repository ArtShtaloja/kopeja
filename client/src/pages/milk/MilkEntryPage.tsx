import { useCallback, useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { isValidIsoDate, milkEntriesSchema, sq, todayIso, type MilkSheetCow } from '@kopeja/shared';
import { CowIcon } from '@/components/icons';
import { fmt } from '@/components/charts/chartUtils';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { ListSkeleton } from '@/components/shared/ListSkeleton';
import { PageHeader } from '@/components/shared/PageHeader';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { keys, useMilkSheet } from '@/lib/queries';
import { DayPicker } from './DayPicker';
import { FarmTotalPanel } from './FarmTotalPanel';
import { MilkEntryRow } from './MilkEntryRow';
import { isNum, parseDecimal, toInput } from './milkUtils';
import { useUnsavedGuard } from './useUnsavedGuard';

const t = sq.milk.entry;
type Mode = 'COWS' | 'FARM';
type Edit = { m: string; e: string };

const rowSchema = milkEntriesSchema.shape.entries.element;

interface Row {
  cow: MilkSheetCow;
  m: string;
  e: string;
  pm: number | null;
  pe: number | null;
  dirty: boolean;
  /** Both fields emptied while the cow had a value: saving clears her entry. */
  clears: boolean;
  total: number | null;
  error?: string;
}

export default function MilkEntryPage() {
  usePageTitle(t.pageTitle);
  const qc = useQueryClient();
  const [sp, setSp] = useSearchParams();
  const today = todayIso();
  const dateParam = sp.get('date');
  const date = dateParam && isValidIsoDate(dateParam) && dateParam <= today ? dateParam : today;

  const [mode, setMode] = useState<Mode>('COWS');
  const [edits, setEdits] = useState<Record<number, Edit>>({});
  const [farmDirty, setFarmDirty] = useState(false);
  const [search, setSearch] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<number, string>>({});
  const listRef = useRef<HTMLUListElement>(null);

  const sheet = useMilkSheet(date);

  const rows = useMemo<Row[]>(() => {
    return (sheet.data?.cows ?? []).map((cow) => {
      const m = edits[cow.id]?.m ?? toInput(cow.morningL);
      const e = edits[cow.id]?.e ?? toInput(cow.eveningL);
      const pm = parseDecimal(m);
      const pe = parseDecimal(e);
      const touched = edits[cow.id] !== undefined;
      const dirty = touched && (Number.isNaN(pm) || Number.isNaN(pe) || pm !== cow.morningL || pe !== cow.eveningL);
      const check = rowSchema.safeParse({ cowId: cow.id, morningL: pm, eveningL: pe });
      const error = dirty && !check.success ? check.error.issues[0]?.message : serverErrors[cow.id];
      const hadValue = cow.morningL !== null || cow.eveningL !== null;
      return {
        cow,
        m,
        e,
        pm,
        pe,
        dirty,
        clears: dirty && hadValue && pm === null && pe === null,
        total: isNum(pm) || isNum(pe) ? Math.round(((isNum(pm) ? pm : 0) + (isNum(pe) ? pe : 0)) * 10) / 10 : null,
        error,
      };
    });
  }, [sheet.data, edits, serverErrors]);

  const dirtyRows = rows.filter((r) => r.dirty);
  const clearRows = dirtyRows.filter((r) => r.clears);
  const hasErrors = dirtyRows.some((r) => r.error);
  const anyDirty = dirtyRows.length > 0 || farmDirty;
  const { guard, dialog } = useUnsavedGuard(anyDirty, {
    title: t.unsavedTitle,
    description: t.unsavedText,
    leave: t.unsavedLeave,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.cow.earTag.toLowerCase().includes(q) || (r.cow.name ?? '').toLowerCase().includes(q));
  }, [rows, search]);

  const entered = rows.reduce((s, r) => s + (r.total ?? 0), 0);
  const filled = rows.filter((r) => r.total !== null).length;

  // A row that was never touched starts from its saved text, then follows what the person types.
  const onRowChange = useCallback(
    (cowId: number, field: 'm' | 'e', value: string) => {
      const cow = sheet.data?.cows.find((c) => c.id === cowId);
      setEdits((prev) => {
        const base = prev[cowId] ?? { m: toInput(cow?.morningL), e: toInput(cow?.eveningL) };
        return { ...prev, [cowId]: { ...base, [field]: value } };
      });
      setServerErrors((s) => (s[cowId] ? { ...s, [cowId]: '' } : s));
    },
    [sheet.data],
  );

  const save = useMutation({
    mutationFn: () => {
      const entries = dirtyRows.map((r) => ({ cowId: r.cow.id, morningL: r.pm, eveningL: r.pe }));
      const parsed = milkEntriesSchema.parse({ date, entries });
      return api.put<{ saved: number; cleared: number }>('/milk/entries', parsed);
    },
    onSuccess: (res) => {
      toast.success(res.cleared > 0 ? t.savedWithCleared(res.saved, res.cleared) : t.saved(res.saved));
      setEdits({});
      setServerErrors({});
      void qc.invalidateQueries({ queryKey: keys.milk });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      if (err instanceof ApiError && err.fieldErrors) {
        const next: Record<number, string> = {};
        for (const [path, message] of Object.entries(err.fieldErrors)) {
          const m = /^entries\.(\d+)\./.exec(path);
          const row = m ? dirtyRows[Number(m[1])] : undefined;
          if (row) next[row.cow.id] = message;
        }
        setServerErrors(next);
      }
    },
  });

  function requestSave() {
    if (clearRows.length) setConfirmClear(true);
    else save.mutate();
  }

  function changeDate(next: string) {
    guard(() => {
      setEdits({});
      setServerErrors({});
      setSp(next === today ? {} : { date: next }, { replace: true });
    });
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement) || !e.target.hasAttribute('data-entry-input')) return;
    e.preventDefault();
    const inputs = Array.from(listRef.current?.querySelectorAll<HTMLInputElement>('input[data-entry-input]') ?? []);
    const next = inputs[inputs.indexOf(e.target) + 1];
    if (next) {
      next.focus();
      next.select();
    } else {
      e.target.blur();
    }
  }

  const data = sheet.data;
  const noCows = !!data && data.cows.length === 0;

  return (
    <>
      <PageHeader
        title={t.pageTitle}
        description={t.pageDescription}
        back={{ to: '/lopet/qumeshti', label: t.back }}
      />

      <div className="mb-4 space-y-3">
        <DayPicker date={date} onChange={changeDate} label={t.dateLabel} prevLabel={t.prevDay} nextLabel={t.nextDay} />
        <SegmentedChoice
          aria-label={t.modeAria}
          columns="grid-cols-2"
          value={mode}
          onChange={(v) => guard(() => setMode(v))}
          options={[
            { value: 'COWS' as Mode, label: t.modeCows },
            { value: 'FARM' as Mode, label: t.modeFarm },
          ]}
        />
      </div>

      {sheet.isPending ? (
        <ListSkeleton rows={5} />
      ) : sheet.isError || !data ? (
        <ErrorState message={sq.milk.loadError} onRetry={() => sheet.refetch()} />
      ) : mode === 'FARM' ? (
        <FarmTotalPanel key={`${date}:${data.farmTotal?.totalL ?? 'none'}`} date={date} sheet={data} onDirtyChange={setFarmDirty} />
      ) : noCows ? (
        <EmptyState
          icon={CowIcon}
          title={t.emptyTitle}
          description={t.emptyDescription}
          action={
            <Button asChild>
              <Link to="/lopet">{t.emptyCta}</Link>
            </Button>
          }
        />
      ) : (
        <>
          {/* Sticky: search + running total, always visible while scrolling the cow list */}
          <div className="sticky top-14 z-20 -mx-4 mb-3 space-y-2 border-b bg-background/95 px-4 py-2.5 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-3 lg:top-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                inputMode="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchAria}
                className="pr-10 pl-11"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label={t.clearSearch}
                  className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
              <p>
                <span className="text-muted-foreground">{t.summaryEntered}: </span>
                <span className="font-heading text-lg font-semibold text-forest-900">
                  {fmt(entered)} {sq.milk.unit}
                </span>
                <span className="ml-2 text-xs text-muted-foreground">({t.summaryCows(filled, rows.length)})</span>
              </p>
              <p className="text-xs text-muted-foreground">{t.summaryYesterday(`${fmt(data.yesterdaySumL)} ${sq.milk.unit}`)}</p>
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="rounded-2xl border border-dashed bg-card/60 px-4 py-8 text-center text-sm text-muted-foreground">{t.noResults}</p>
          ) : (
            <ul ref={listRef} onKeyDown={onKeyDown} className="space-y-3">
              {filtered.map((r) => (
                <MilkEntryRow
                  key={r.cow.id}
                  cow={r.cow}
                  morning={r.m}
                  evening={r.e}
                  total={r.total}
                  dirty={r.dirty}
                  error={r.error}
                  onChange={onRowChange}
                />
              ))}
            </ul>
          )}

          {/* Save bar stays above the bottom navigation on phones */}
          <div className="sticky bottom-20 z-20 mt-4 rounded-3xl border bg-card/95 p-3 shadow-lift backdrop-blur lg:bottom-4">
            {hasErrors && <p className="mb-2 text-center text-sm font-medium text-destructive">{t.fixErrors}</p>}
            <Button size="lg" className="w-full" disabled={dirtyRows.length === 0 || hasErrors || save.isPending} onClick={requestSave}>
              {save.isPending && <Loader2 className="animate-spin" />}
              {save.isPending ? t.saving : dirtyRows.length === 0 ? t.nothingToSave : t.saveAll(dirtyRows.length)}
            </Button>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={t.confirmClearTitle}
        description={t.confirmClearText(clearRows.length)}
        confirmLabel={t.confirmClearButton}
        destructive={false}
        loading={save.isPending}
        onConfirm={() => {
          setConfirmClear(false);
          save.mutate();
        }}
      />
      {dialog}
    </>
  );
}
