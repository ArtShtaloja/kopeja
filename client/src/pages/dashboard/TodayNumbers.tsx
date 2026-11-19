import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Egg, Milk, Minus } from 'lucide-react';
import { sq } from '@kopeja/shared';
import { ErrorState } from '@/components/shared/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { fmt, fmtInt, signed } from '@/components/charts/chartUtils';
import { useDashboardToday } from '@/lib/queries';

const t = sq.dashboard.numbers;

interface CardProps {
  icon: typeof Milk;
  label: string;
  today: number;
  yesterday: number;
  /** Formats a quantity, e.g. "12,4 L". */
  format: (n: number) => string;
  /** Formats a signed difference. */
  formatDelta: (n: number) => string;
  to: string;
  tone: string;
}

/** One big number for today with a comparison to yesterday. */
function NumberCard({ icon: Icon, label, today, yesterday, format, formatDelta, to, tone }: CardProps) {
  const diff = today - yesterday;
  const noToday = today === 0;
  const lower = !noToday && yesterday > 0 && diff < 0;
  const DeltaIcon = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Minus;
  const deltaTone = diff > 0 ? 'text-forest-700' : diff < 0 ? 'text-earth-600' : 'text-muted-foreground';

  return (
    <section className="flex flex-col rounded-3xl border bg-card p-5 shadow-soft">
      <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <span className={`grid size-8 place-items-center rounded-xl ${tone}`}>
          <Icon className="size-4.5" />
        </span>
        {label}
      </p>
      <p className="mt-3 font-heading text-4xl leading-none font-semibold text-forest-900 sm:text-5xl">
        {noToday ? <span className="text-muted-foreground">—</span> : format(today)}
        {!noToday && lower && <span className="ml-2 align-middle font-sans text-sm font-medium text-muted-foreground">{t.untilNow}</span>}
      </p>

      <div className="mt-3 text-sm">
        {noToday ? (
          <p className="text-muted-foreground">{t.noToday}</p>
        ) : yesterday === 0 ? (
          <p className="text-muted-foreground">{t.noYesterday}</p>
        ) : (
          <p className={`flex items-center gap-1.5 font-semibold ${deltaTone}`}>
            <DeltaIcon className="size-4" aria-hidden="true" />
            {diff === 0 ? t.sameAsYesterday : `${formatDelta(diff)} ${diff > 0 ? t.moreThanYesterday : t.lessThanYesterday}`}
          </p>
        )}
        <p className="mt-1 text-muted-foreground">{t.yesterday(yesterday > 0 ? format(yesterday) : '—')}</p>
      </div>

      <Link
        to={to}
        className="mt-auto inline-flex min-h-11 items-center pt-3 text-sm font-semibold text-forest-700 underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {t.enter}
      </Link>
    </section>
  );
}

/** Today's milk and eggs compared to yesterday. */
export function TodayNumbers() {
  const query = useDashboardToday();
  return (
    <section aria-labelledby="numbers-title">
      <h2 id="numbers-title" className="sr-only">
        {t.title}
      </h2>
      {query.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2" aria-busy="true" aria-label={sq.dashboard.loading}>
          <Skeleton className="h-52 rounded-3xl" />
          <Skeleton className="h-52 rounded-3xl" />
        </div>
      ) : query.isError ? (
        <ErrorState message={sq.dashboard.sectionLoadFailed} onRetry={() => void query.refetch()} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberCard
            icon={Milk}
            label={t.milk}
            today={query.data.milk.todayL}
            yesterday={query.data.milk.yesterdayL}
            format={(n) => `${fmt(n)} ${t.liters}`}
            formatDelta={(n) => `${signed(n)} ${t.liters}`}
            to="/lopet/qumeshti/regjistro"
            tone="bg-forest-50 text-forest-700"
          />
          <NumberCard
            icon={Egg}
            label={t.eggs}
            today={query.data.eggs.today}
            yesterday={query.data.eggs.yesterday}
            format={(n) => `${fmtInt(n)} ${t.eggsUnit}`}
            formatDelta={(n) => `${signed(n, 0)}`}
            to="/pulat/vezet/regjistro"
            tone="bg-earth-100 text-earth-600"
          />
        </div>
      )}
    </section>
  );
}
