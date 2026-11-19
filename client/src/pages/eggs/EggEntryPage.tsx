import { useCallback, useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Bird, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { eggEntriesSchema, isValidIsoDate, sq, todayIso, type EggSheetFlock } from '@kopeja/shared';
import { fmtInt } from '@/components/charts/chartUtils';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { ListSkeleton } from '@/components/shared/ListSkeleton';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { keys, useEggSheet } from '@/lib/queries';
import { DayPicker } from '@/pages/milk/DayPicker';
import { isNum, parseInteger } from '@/pages/milk/milkUtils';
import { useUnsavedGuard } from '@/pages/milk/useUnsavedGuard';
import { EggEntryRow } from './EggEntryRow';
import { isEmptyEggRow, layingRate, validateEggRow } from './eggUtils';

const t = sq.eggs.entry;
type Edit = { t: string; b: string };

interface Row {
  flock: EggSheetFlock;
  t: string;
  b: string;
  pt: number | null;
  pb: number | null;
  dirty: boolean;
  clears: boolean;
  rate: number | null;
  error?: string;
}

const toText = (n: number | null) => (n === null ? '' : String(n));

export default function EggEntryPage() {
  usePageTitle(t.pageTitle);
  const qc = useQueryClient();
  const [sp, setSp] = useSearchParams();
  const today = todayIso();
  const dateParam = sp.get('date');
  const date = dateParam && isValidIsoDate(dateParam) && dateParam <= today ? dateParam : today;

  const [edits, setEdits] = useState<Record<number, Edit>>({});
  const [serverErrors, setServerErrors] = useState<Record<number, string>>({});
  const [confirmClear, setConfirmClear] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);

  const sheet = useEggSheet(date);

  const rows = useMemo<Row[]>(
    () =>
      (sheet.data?.flocks ?? []).map((flock) => {
        const origT = flock.eggsTotal;
        const origB = flock.eggsBroken;
        const txt = edits[flock.id]?.t ?? toText(origT);
        const brk = edits[flock.id]?.b ?? toText(origB);
        const pt = parseInteger(txt);
        const pb = parseInteger(brk);
        const touched = edits[flock.id] !== undefined;
        const unchanged = isEmptyEggRow(pt, pb) ? origT === null : pt === origT && (pb ?? 0) === (origB ?? 0);
        const dirty = touched && (Number.isNaN(pt) || Number.isNaN(pb) || !unchanged);
        const live = dirty ? validateEggRow(pt, pb) : undefined;
        return {
          flock,
          t: txt,
          b: brk,
          pt,
          pb,
          dirty,
          clears: dirty && origT !== null && isEmptyEggRow(pt, pb),
          rate: layingRate(pt, flock.currentCount),
          error: live ?? (serverErrors[flock.id] || undefined),
        };
      }),
    [sheet.data, edits, serverErrors],
  );

  const dirtyRows = rows.filter((r) => r.dirty);
  const clearRows = dirtyRows.filter((r) => r.clears);
  const hasErrors = dirtyRows.some((r) => r.error);
  const { guard, dialog } = useUnsavedGuard(dirtyRows.length > 0, {
    title: t.unsavedTitle,
    description: t.unsavedText,
    leave: t.unsavedLeave,
  });

  const entered = rows.reduce((s, r) => s + (isNum(r.pt) ? r.pt : 0), 0);
  const yesterdayTotal = rows.reduce((s, r) => s + (r.flock.yesterdayTotal ?? 0), 0);

  const onRowChange = useCallback(
    (flockId: number, field: 't' | 'b', value: string) => {
      const flock = sheet.data?.flocks.find((f) => f.id === flockId);
      setEdits((prev) => {
        const base = prev[flockId] ?? { t: toText(flock?.eggsTotal ?? null), b: toText(flock?.eggsBroken ?? null) };
        return { ...prev, [flockId]: { ...base, [field]: value } };
      });
      setServerErrors((s) => (s[flockId] ? { ...s, [flockId]: '' } : s));
    },
    [sheet.data],
  );

  const save = useMutation({
    mutationFn: async () => {
      const toSave = dirtyRows.filter((r) => isNum(r.pt));
      let saved = 0;
      if (toSave.length) {
        const body = eggEntriesSchema.parse({
          date,
          entries: toSave.map((r) => ({ flockId: r.flock.id, eggsTotal: r.pt, eggsBroken: r.pb ?? 0 })),
        });
        await api.put('/eggs/entries', body);
        saved = toSave.length;
      }
      for (const r of clearRows) await api.delete(`/eggs/entries?flockId=${r.flock.id}&date=${date}`);
      return { saved, cleared: clearRows.length };
    },
    onSuccess: (res) => {
      toast.success(res.cleared > 0 ? t.savedWithCleared(res.saved, res.cleared) : t.saved(res.saved));
      setEdits({});
      setServerErrors({});
      void qc.invalidateQueries({ queryKey: keys.eggs });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      if (err instanceof ApiError && err.fieldErrors) {
        const next: Record<number, string> = {};
        const sent = dirtyRows.filter((r) => isNum(r.pt));
        for (const [path, message] of Object.entries(err.fieldErrors)) {
          const m = /^entries\.(\d+)\./.exec(path);
          const row = m ? sent[Number(m[1])] : undefined;
          if (row) next[row.flock.id] = message;
        }
        setServerErrors(next);
      }
    },
  });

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

  return (
    <>
      <PageHeader title={t.pageTitle} description={t.pageDescription} back={{ to: '/pulat/vezet', label: t.back }} />

      <div className="mb-4">
        <DayPicker date={date} onChange={changeDate} label={t.dateLabel} prevLabel={t.prevDay} nextLabel={t.nextDay} />
      </div>

      {sheet.isPending ? (
        <ListSkeleton rows={3} />
      ) : sheet.isError || !data ? (
        <ErrorState message={sq.eggs.loadError} onRetry={() => sheet.refetch()} />
      ) : data.flocks.length === 0 ? (
        <EmptyState
          icon={Bird}
          title={t.emptyTitle}
          description={t.emptyDescription}
          action={
            <Button asChild>
              <Link to="/pulat">{t.emptyCta}</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 rounded-2xl border bg-card px-4 py-2.5 text-sm shadow-soft">
            <p>
              <span className="text-muted-foreground">{t.summaryEntered}: </span>
              <span className="font-heading text-lg font-semibold text-forest-900">{fmtInt(entered)}</span>
            </p>
            <p className="text-xs text-muted-foreground">{t.summaryYesterday(fmtInt(yesterdayTotal))}</p>
          </div>

          <ul ref={listRef} onKeyDown={onKeyDown} className="space-y-3">
            {rows.map((r) => (
              <EggEntryRow key={r.flock.id} flock={r.flock} total={r.t} broken={r.b} rate={r.rate} dirty={r.dirty} error={r.error} onChange={onRowChange} />
            ))}
          </ul>

          <div className="sticky bottom-20 z-20 mt-4 rounded-3xl border bg-card/95 p-3 shadow-lift backdrop-blur lg:bottom-4">
            {hasErrors && <p className="mb-2 text-center text-sm font-medium text-destructive">{t.fixErrors}</p>}
            <Button
              size="lg"
              className="w-full"
              disabled={dirtyRows.length === 0 || hasErrors || save.isPending}
              onClick={() => (clearRows.length ? setConfirmClear(true) : save.mutate())}
            >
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
