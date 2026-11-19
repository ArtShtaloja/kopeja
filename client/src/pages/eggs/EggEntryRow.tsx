import { memo } from 'react';
import { Bird, ShieldAlert } from 'lucide-react';
import { formatDate, sq, type EggSheetFlock } from '@kopeja/shared';
import { fmt, fmtInt } from '@/components/charts/chartUtils';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { Input } from '@/components/ui/input';
import { flockPhotoUrl } from '@/lib/queries';
import { rateHint } from './eggUtils';

const t = sq.eggs.entry;

interface Props {
  flock: EggSheetFlock;
  total: string;
  broken: string;
  rate: number | null;
  dirty: boolean;
  error?: string;
  onChange: (flockId: number, field: 't' | 'b', value: string) => void;
}

/** One flock on the egg screen: hens, yesterday's eggs, two integer inputs and the live laying rate. */
export const EggEntryRow = memo(function EggEntryRow({ flock, total, broken, rate, dirty, error, onChange }: Props) {
  const hint = rate === null ? null : rateHint(rate);
  return (
    <li
      className={`rounded-3xl border bg-card p-3 shadow-soft transition-colors sm:p-4 ${
        error ? 'border-destructive/60' : dirty ? 'border-forest-400 ring-1 ring-forest-300' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <PhotoThumb src={flock.photoId ? flockPhotoUrl(flock.photoId, true) : null} alt="" Fallback={Bird} className="size-12 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-base leading-tight font-semibold text-forest-900">{flock.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {t.hens(flock.currentCount)}
            {flock.locationName ? ` · ${flock.locationName}` : ''}
          </p>
          <p className="text-xs text-muted-foreground">{flock.yesterdayTotal === null ? t.rowYesterdayNone : t.rowYesterday(fmtInt(flock.yesterdayTotal))}</p>
        </div>
        {rate !== null && hint && (
          <div className="text-right">
            <p className="font-heading text-xl font-semibold text-forest-900">{t.rate(fmt(rate))}</p>
            <p className={`text-xs font-semibold ${hint.tone}`}>{hint.label}</p>
          </div>
        )}
      </div>

      {flock.withdrawalUntil && (
        <p className="mt-2.5 flex items-start gap-2 rounded-xl bg-red-100 px-3 py-2 text-sm font-semibold text-red-800">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t.withdrawal(formatDate(flock.withdrawalUntil))}
        </p>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        {(
          [
            ['t', t.total, total],
            ['b', t.broken, broken],
          ] as const
        ).map(([field, label, value]) => (
          <label key={field} className="block">
            <span className="mb-1 block text-xs font-semibold text-forest-900">{label}</span>
            <Input
              data-entry-input
              inputMode="numeric"
              enterKeyHint="next"
              autoComplete="off"
              placeholder="0"
              aria-label={`${flock.name} – ${label}`}
              aria-invalid={!!error || undefined}
              value={value}
              onChange={(e) => onChange(flock.id, field, e.target.value)}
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
