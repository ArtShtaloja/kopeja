import { TriangleAlert } from 'lucide-react';
import { diffDays, formatDate, sq, todayIso } from '@kopeja/shared';
import { activeOnly, type WithdrawalEntry } from './healthUtils';

const t = sq.health;

interface Props {
  items: WithdrawalEntry[];
  /** Smaller version for profile headers. */
  compact?: boolean;
  className?: string;
}

/** Big red "do not sell until …" warning; renders nothing when no withdrawal period is active. */
export function WithdrawalBanner({ items, compact = false, className = '' }: Props) {
  const today = todayIso();
  const active = activeOnly(items, today);
  if (active.length === 0) return null;
  return (
    <div
      role="alert"
      className={`rounded-2xl border-2 border-red-300 bg-red-50 ${compact ? 'p-3' : 'p-4'} ${className}`}
    >
      <ul className="space-y-2">
        {active.map((w) => (
          <li key={w.product} className="flex items-start gap-3">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-red-600 text-white">
              <TriangleAlert className="size-4.5" />
            </span>
            <div className="min-w-0">
              <p className={`font-heading font-semibold text-red-900 ${compact ? 'text-base' : 'text-lg'}`}>
                {t.withdrawalSentence[w.product](formatDate(w.until))}
              </p>
              <p className="text-sm text-red-800/80">{t.daysLeft(diffDays(today, w.until))}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
