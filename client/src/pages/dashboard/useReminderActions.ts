import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { sq, type DashboardTodayDTO } from '@kopeja/shared';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { keys } from '@/lib/queries';

const t = sq.reminders.toasts;

function without(data: DashboardTodayDTO | undefined, key: string): DashboardTodayDTO | undefined {
  if (!data) return data;
  const gone = data.reminders.find((r) => r.key === key);
  if (!gone) return data;
  return {
    ...data,
    reminders: data.reminders.filter((r) => r.key !== key),
    counts: { ...data.counts, [gone.type]: Math.max(0, data.counts[gone.type] - 1) },
  };
}

/**
 * "U krye" and "Shtyje" for dashboard reminders. The row disappears at once (optimistic) and comes
 * back if the request fails; every success shows a toast with "Zhbëj" (undo).
 */
export function useReminderActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: keys.dashboardToday });

  const undo = useMutation({
    mutationFn: (key: string) => api.post('/reminders/undo', { key }),
    onSuccess: () => {
      toast.success(t.undone);
    },
    onError: (e) => toast.error(errorMessage(e, t.failed)),
    onSettled: refresh,
  });

  async function optimistic(key: string) {
    await qc.cancelQueries({ queryKey: keys.dashboardToday });
    const previous = qc.getQueryData<DashboardTodayDTO>(keys.dashboardToday);
    qc.setQueryData<DashboardTodayDTO | undefined>(keys.dashboardToday, (d) => without(d, key));
    return { previous };
  }
  const rollback = (previous: DashboardTodayDTO | undefined) => qc.setQueryData(keys.dashboardToday, previous);

  const done = useMutation({
    mutationFn: (key: string) => api.post('/reminders/done', { key }),
    onMutate: optimistic,
    onError: (e, _key, ctx) => {
      rollback(ctx?.previous);
      toast.error(errorMessage(e, t.failed));
    },
    onSuccess: (_d, key) => {
      toast.success(t.done, { action: { label: t.undo, onClick: () => undo.mutate(key) } });
    },
    onSettled: refresh,
  });

  const snooze = useMutation({
    mutationFn: ({ key, days }: { key: string; days: 1 | 3 | 7 }) => api.post('/reminders/snooze', { key, days }),
    onMutate: ({ key }) => optimistic(key),
    onError: (e, _v, ctx) => {
      rollback(ctx?.previous);
      toast.error(errorMessage(e, t.failed));
    },
    onSuccess: (_d, { key, days }) => {
      toast.success(t.snoozed(days), { action: { label: t.undo, onClick: () => undo.mutate(key) } });
    },
    onSettled: refresh,
  });

  return { done, snooze, undo };
}
