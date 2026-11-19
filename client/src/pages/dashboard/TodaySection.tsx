import { useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { sq, type ReminderDTO, type ReminderType } from '@kopeja/shared';
import { ErrorState } from '@/components/shared/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useDashboardToday } from '@/lib/queries';
import { ReminderRow } from './ReminderRow';
import { GROUP_ORDER, SEVERITY_STYLES, worstSeverity } from './reminderMeta';
import { useReminderActions } from './useReminderActions';

const t = sq.reminders;
const PREVIEW = 5;

function TodaySkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label={sq.dashboard.loading}>
      <Skeleton className="h-6 w-48" />
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-28 rounded-2xl" />
      ))}
    </div>
  );
}

function Group({
  type,
  list,
  count,
  actions,
  onRegisterVaccine,
}: {
  type: ReminderType;
  list: ReminderDTO[];
  count: number;
  actions: ReturnType<typeof useReminderActions>;
  onRegisterVaccine: (r: ReminderDTO) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const style = SEVERITY_STYLES[worstSeverity(list)];
  const shown = expanded ? list : list.slice(0, PREVIEW);
  const headingId = `reminders-${type}`;
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="mb-2.5 flex items-center gap-2.5 font-heading text-base font-semibold text-forest-900 sm:text-lg">
        <span className={`size-2.5 rounded-full ${style.dot}`} aria-hidden="true" />
        {t.groups[type]}
        <span className={`rounded-full px-2.5 py-0.5 font-sans text-xs font-bold ${style.badge}`}>{Math.max(count, list.length)}</span>
      </h3>
      <ul className="space-y-2.5">
        {shown.map((r) => (
          <ReminderRow key={r.key} reminder={r} onDone={(k) => actions.done.mutate(k)} onSnooze={(k, days) => actions.snooze.mutate({ key: k, days })} onRegisterVaccine={onRegisterVaccine} />
        ))}
      </ul>
      {list.length > PREVIEW && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="mt-2 inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-forest-700 transition-colors hover:bg-forest-50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {expanded ? t.showLess : t.showAll(list.length)}
        </button>
      )}
    </section>
  );
}

/** "Sot": everything that needs attention today, grouped by kind and urgency. */
export function TodaySection({ onRegisterVaccine }: { onRegisterVaccine: (r: ReminderDTO) => void }) {
  const query = useDashboardToday();
  const actions = useReminderActions();
  const data = query.data;
  const total = data ? data.reminders.length : 0;

  return (
    <section aria-labelledby="today-title" className="rounded-3xl border bg-card p-4 shadow-soft sm:p-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-forest-50 text-forest-700">
            <CalendarCheck className="size-5" />
          </span>
          <div>
            <h2 id="today-title" className="font-heading text-xl font-semibold text-forest-900">
              {t.title}
            </h2>
            <p className="text-sm text-muted-foreground">{t.subtitle}</p>
          </div>
        </div>
        {data && total > 0 && <span className="rounded-full bg-forest-100 px-3 py-1 text-sm font-semibold text-forest-800">{t.total(total)}</span>}
      </header>

      {query.isPending ? (
        <TodaySkeleton />
      ) : query.isError ? (
        <ErrorState message={t.loadFailed} onRetry={() => void query.refetch()} />
      ) : total === 0 ? (
        <p className="rounded-2xl bg-forest-50 px-4 py-6 text-center text-[0.95rem] font-semibold text-forest-800" role="status">
          {t.allClear}
        </p>
      ) : (
        <div className="space-y-6">
          {GROUP_ORDER.map((type) => {
            const list = query.data.reminders.filter((r) => r.type === type);
            return list.length ? (
              <Group key={type} type={type} list={list} count={query.data.counts[type]} actions={actions} onRegisterVaccine={onRegisterVaccine} />
            ) : null;
          })}
        </div>
      )}
    </section>
  );
}
