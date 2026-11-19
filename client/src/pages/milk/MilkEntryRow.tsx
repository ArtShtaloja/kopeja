import { memo } from 'react';
import { ShieldAlert } from 'lucide-react';
import { formatDate, sq, type MilkSheetCow } from '@kopeja/shared';
import { fmt } from '@/components/charts/chartUtils';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { Input } from '@/components/ui/input';
import { cowPhotoUrl } from '@/lib/queries';

const t = sq.milk.entry;

interface Props {
  cow: MilkSheetCow;
  morning: string;
  evening: string;
  total: number | null;
  dirty: boolean;
  error?: string;
  onChange: (cowId: number, field: 'm' | 'e', value: string) => void;
}

/** One cow on the milking screen: yesterday's value, two big inputs and the live total. */
export const MilkEntryRow = memo(function MilkEntryRow({ cow, morning, evening, total, dirty, error, onChange }: Props) {
  const title = cow.name || cow.earTag;
  return (
    <li
      className={`rounded-3xl border bg-card p-3 shadow-soft transition-colors sm:p-4 ${
        error ? 'border-destructive/60' : dirty ? 'border-forest-400 ring-1 ring-forest-300' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <PhotoThumb src={cow.photoId ? cowPhotoUrl(cow.photoId, true) : null} alt="" className="size-12 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-base leading-tight font-semibold text-forest-900">{title}</p>
          <p className="truncate text-xs text-muted-foreground">
            <span className="font-mono font-semibold">{cow.earTag}</span>
            {cow.locationName ? ` · ${cow.locationName}` : ''}
          </p>
          <p className="text-xs text-muted-foreground">
            {cow.yesterdayL === null ? t.rowYesterdayNone : t.rowYesterday(`${fmt(cow.yesterdayL)} ${sq.milk.unit}`)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">{t.total}</p>
          <p className="font-heading text-xl font-semibold text-forest-900">{total === null ? '—' : `${fmt(total)}`}</p>
        </div>
      </div>

      {cow.withdrawalUntil && (
        <p className="mt-2.5 flex items-start gap-2 rounded-xl bg-red-100 px-3 py-2 text-sm font-semibold text-red-800">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t.withdrawal(formatDate(cow.withdrawalUntil))}
        </p>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        {(
          [
            ['m', t.morning, morning],
            ['e', t.evening, evening],
          ] as const
        ).map(([field, label, value]) => (
          <label key={field} className="block">
            <span className="mb-1 block text-xs font-semibold text-forest-900">
              {label} <span className="font-normal text-muted-foreground">({t.litersHint})</span>
            </span>
            <Input
              data-entry-input
              inputMode="decimal"
              enterKeyHint="next"
              autoComplete="off"
              placeholder="0,0"
              aria-label={`${title} – ${label}`}
              aria-invalid={!!error || undefined}
              value={value}
              onChange={(e) => onChange(cow.id, field, e.target.value)}
              className="h-12 text-center text-lg font-semibold md:text-lg"
            />
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </li>
  );
});
