import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate, formatNumber, type FlockDTO, type MortalityDTO } from '@kopeja/shared';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { keys, useMortality } from '@/lib/queries';
import { MortalityDialog } from './MortalityDialog';
import { birdCount, formatPercent, mortalityPercent } from './flockUtils';

function Stat({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'warn' }) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-soft">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={`mt-1 font-heading text-2xl font-semibold ${tone === 'warn' ? 'text-earth-600' : 'text-forest-800'}`}>
        {value}
      </p>
    </div>
  );
}

export function MortalityTab({ flock }: { flock: FlockDTO }) {
  const qc = useQueryClient();
  const log = useMortality(flock.id);
  const [adding, setAdding] = useState(false);
  const [toDelete, setToDelete] = useState<MortalityDTO | null>(null);

  const remove = useMutation({
    mutationFn: (entry: MortalityDTO) => api.delete<FlockDTO>(`/flocks/${flock.id}/mortality/${entry.id}`),
    onSuccess: (updated) => {
      qc.setQueryData(keys.flock(flock.id), updated);
      void qc.invalidateQueries({ queryKey: keys.mortality(flock.id) });
      void qc.invalidateQueries({ queryKey: keys.flocks });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      toast.success('Regjistrimi u fshi dhe numri aktual u përditësua.');
      setToDelete(null);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Numri aktual" value={formatNumber(flock.currentCount)} />
        <Stat label="Numri fillestar" value={formatNumber(flock.startingCount)} />
        <Stat label="Ngordhur gjithsej" value={formatNumber(flock.mortalityTotal)} tone={flock.mortalityTotal > 0 ? 'warn' : 'default'} />
        <Stat label="Ngordhshmëria" value={formatPercent(mortalityPercent(flock))} tone={flock.mortalityTotal > 0 ? 'warn' : 'default'} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-semibold text-forest-900">Regjistri i ngordhjeve</h2>
        <Button size="lg" onClick={() => setAdding(true)} disabled={flock.currentCount === 0}>
          <Plus /> Regjistro ngordhje
        </Button>
      </div>

      {log.isPending ? (
        <div className="space-y-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-2xl" />
          ))}
        </div>
      ) : log.isError ? (
        <ErrorState message="Regjistri nuk u ngarkua." onRetry={() => void log.refetch()} />
      ) : log.data.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Asnjë ngordhje e regjistruar"
          description="Kur ngordh një pulë, regjistroni datën, numrin dhe shkakun. Numri aktual i tufës përditësohet vetë."
          action={
            <Button size="lg" onClick={() => setAdding(true)} disabled={flock.currentCount === 0}>
              <Plus /> Regjistro ngordhje
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-border/70 overflow-hidden rounded-3xl border bg-card shadow-soft">
          {log.data.map((entry) => (
            <li key={entry.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-earth-100 font-heading text-lg font-semibold text-earth-700">
                {entry.count}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-forest-900">
                  {birdCount(entry.count)} · {formatDate(entry.date)}
                </p>
                <p className="truncate text-sm text-muted-foreground">{entry.cause || 'Pa shkak të shënuar'}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive"
                aria-label={`Fshij regjistrimin e ${formatDate(entry.date)}`}
                onClick={() => setToDelete(entry)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <MortalityDialog flock={flock} open={adding} onOpenChange={setAdding} />

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Të fshihet ky regjistrim?"
        description={
          toDelete
            ? `Regjistrimi i ${formatDate(toDelete.date)} (${birdCount(toDelete.count)}) do të fshihet dhe numri aktual i tufës do të rritet me ${toDelete.count}.`
            : undefined
        }
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete)}
      />
    </div>
  );
}
