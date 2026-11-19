import { useMemo, useState } from 'react';
import { FileSpreadsheet, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { addDays, diffDays, isValidIsoDate, sq, todayIso } from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { FormField } from '@/components/shared/FormField';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { buildQuery } from '@/lib/api';
import { SettingsCard } from './SettingsCard';
import { useDownload } from './downloadFile';

type SheetKey = keyof typeof sq.reports.export.sheets;
const SHEET_KEYS: SheetKey[] = ['animals', 'vaccines', 'milk', 'eggs', 'breeding'];
const RANGE_SHEETS: SheetKey[] = ['vaccines', 'milk', 'eggs', 'breeding'];
type AnimalStatus = 'ACTIVE' | 'ARCHIVE' | 'ALL';
const MAX_DAYS = 730;

/** Excel export: choose the sheets, the period and which cows go into the animal list. */
export function ExportCard() {
  const today = todayIso();
  const [sheets, setSheets] = useState<Record<SheetKey, boolean>>({ animals: true, vaccines: true, milk: true, eggs: true, breeding: false });
  const [from, setFrom] = useState(addDays(today, -29));
  const [to, setTo] = useState(today);
  const [status, setStatus] = useState<AnimalStatus>('ACTIVE');
  const { busy, run } = useDownload();

  const selected = SHEET_KEYS.filter((k) => sheets[k]);
  const needsRange = RANGE_SHEETS.some((k) => sheets[k]);

  const problem = useMemo(() => {
    const t = sq.reports.export.errors;
    if (selected.length === 0) return t.noSheets;
    if (!needsRange) return null;
    if (!isValidIsoDate(from) || !isValidIsoDate(to)) return t.rangeInvalid;
    if (from > to) return t.rangeOrder;
    if (to > today) return t.rangeFuture;
    if (diffDays(from, to) > MAX_DAYS) return t.rangeTooLong;
    return null;
  }, [selected.length, needsRange, from, to, today]);

  function setPreset(kind: 'last30' | 'month' | 'year') {
    setTo(today);
    if (kind === 'last30') setFrom(addDays(today, -29));
    else if (kind === 'month') setFrom(`${today.slice(0, 7)}-01`);
    else setFrom(`${today.slice(0, 4)}-01-01`);
  }

  async function download() {
    if (problem) return toast.error(problem);
    const url = `/api/reports/export.xlsx${buildQuery({
      sheets: selected.join(','),
      from: needsRange ? from : undefined,
      to: needsRange ? to : undefined,
      status,
    })}`;
    const result = await run(url, 'kopeja-eksport.xlsx', sq.reports.export.failed);
    if (result) toast.success(sq.reports.export.success(result.fileName));
  }

  return (
    <SettingsCard icon={FileSpreadsheet} title={sq.reports.export.title} description={sq.reports.export.description}>
      <div className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-forest-900">{sq.reports.export.sheetsLabel}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {SHEET_KEYS.map((k) => (
              <label
                key={k}
                className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors ${
                  sheets[k] ? 'border-forest-500 bg-forest-50/60' : 'bg-card hover:bg-muted/40'
                }`}
              >
                <Checkbox
                  checked={sheets[k]}
                  onCheckedChange={(v) => setSheets((s) => ({ ...s, [k]: v === true }))}
                  className="mt-0.5 size-5"
                />
                <span>
                  <span className="block text-sm font-semibold">{sq.reports.export.sheets[k]}</span>
                  <span className="block text-xs text-muted-foreground">{sq.reports.export.sheetHints[k]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {sheets.animals && (
          <FormField label={sq.reports.export.animalsLabel}>
            <SegmentedChoice<AnimalStatus>
              aria-label={sq.reports.export.animalsLabel}
              columns="grid-cols-1 sm:grid-cols-3"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'ACTIVE', label: sq.reports.export.animalsOptions.ACTIVE },
                { value: 'ARCHIVE', label: sq.reports.export.animalsOptions.ARCHIVE },
                { value: 'ALL', label: sq.reports.export.animalsOptions.ALL },
              ]}
            />
          </FormField>
        )}

        {needsRange && (
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-forest-900">{sq.reports.export.rangeLabel}</legend>
            <div className="flex flex-wrap gap-2">
              {(['last30', 'month', 'year'] as const).map((p) => (
                <Button key={p} type="button" variant="outline" size="sm" onClick={() => setPreset(p)}>
                  {sq.reports.export.presets[p]}
                </Button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label={sq.reports.export.from} htmlFor="export-from">
                <DateInput id="export-from" value={from} onChange={setFrom} max={today} invalid={!!problem && !isValidIsoDate(from)} />
              </FormField>
              <FormField label={sq.reports.export.to} htmlFor="export-to">
                <DateInput id="export-to" value={to} onChange={setTo} max={today} invalid={!!problem && !isValidIsoDate(to)} />
              </FormField>
            </div>
          </fieldset>
        )}

        {problem && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {problem}
          </p>
        )}

        <Button size="lg" onClick={download} disabled={busy || !!problem} className="w-full sm:w-auto">
          {busy ? <Loader2 className="animate-spin" /> : <FileSpreadsheet />}
          {busy ? sq.reports.export.downloading : sq.reports.export.download}
        </Button>
      </div>
    </SettingsCard>
  );
}
