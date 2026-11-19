import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';

interface Props {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** Change versus before: up/down arrow, green when `good`, red otherwise. */
  delta?: { text: string; direction: 'up' | 'down' | 'flat'; good: boolean };
  /** Smaller type for rows of three cards on a phone. */
  compact?: boolean;
}

export function KpiCard({ label, value, hint, delta, compact }: Props) {
  return (
    <div className={`rounded-3xl border bg-card shadow-soft sm:p-5 ${compact ? 'p-3' : 'p-4'}`}>
      <p className={`font-semibold tracking-wide text-muted-foreground uppercase ${compact ? 'text-[0.65rem] sm:text-xs' : 'text-xs'}`}>{label}</p>
      <p className={`mt-1 font-heading font-semibold text-forest-900 sm:text-3xl ${compact ? 'text-lg' : 'text-2xl'}`}>{value}</p>
      {delta && (
        <p
          className={`mt-1 inline-flex items-center gap-1 text-sm font-semibold ${
            delta.direction === 'flat' ? 'text-muted-foreground' : delta.good ? 'text-forest-600' : 'text-destructive'
          }`}
        >
          {delta.direction === 'up' && <ArrowUp className="size-4" aria-hidden="true" />}
          {delta.direction === 'down' && <ArrowDown className="size-4" aria-hidden="true" />}
          {delta.text}
        </p>
      )}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
