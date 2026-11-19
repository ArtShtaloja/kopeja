import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Baby, Flame, Stethoscope, Syringe } from 'lucide-react';
import { toast } from 'sonner';
import { sq, type BreedingEventDTO, type BreedingKind, type CowBreedingDTO, type CowDetail } from '@kopeja/shared';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { useCowBreeding } from '@/lib/queries';
import { BreedingEventDialog } from '../breeding/BreedingEventDialog';
import { BreedingStatusHeader } from '../breeding/BreedingStatusHeader';
import { BreedingTimeline } from '../breeding/BreedingTimeline';
import { CalfProfilesDialog } from '../breeding/CalfProfilesDialog';
import { CalvesSection } from '../breeding/CalvesSection';
import { applyBreedingResult, newestCalving } from '../breeding/breedingUtils';

const t = sq.breeding;

const ACTIONS: { kind: BreedingKind; label: string; icon: typeof Flame }[] = [
  { kind: 'HEAT', label: t.actions.heat, icon: Flame },
  { kind: 'INSEMINATION', label: t.actions.insemination, icon: Syringe },
  { kind: 'PREGNANCY_CHECK', label: t.actions.check, icon: Stethoscope },
  { kind: 'CALVING', label: t.actions.calving, icon: Baby },
];

interface DialogState {
  kind: BreedingKind;
  event: BreedingEventDTO | null;
}

/** "Riprodhimi" tab: status, automatic dates, breeding events, calves and calf profiles. */
export function BreedingTab({ cow }: { cow: CowDetail }) {
  const qc = useQueryClient();
  const isFemale = cow.sex === 'FEMALE';
  const canEdit = cow.status === 'ACTIVE';
  const query = useCowBreeding(cow.id, isFemale);

  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [toDelete, setToDelete] = useState<BreedingEventDTO | null>(null);
  const [calvingId, setCalvingId] = useState<number | null>(null);

  const remove = useMutation({
    mutationFn: (e: BreedingEventDTO) => api.delete<CowBreedingDTO>(`/breeding/events/${e.id}`),
    onSuccess: (data) => {
      applyBreedingResult(qc, cow.id, data);
      setToDelete(null);
      toast.success(t.deleteDialog.done);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  if (!isFemale) {
    return <EmptyState icon={Baby} title={t.tab.maleTitle} description={t.tab.maleNote} />;
  }
  if (query.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-20 rounded-3xl" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-48 rounded-3xl" />
      </div>
    );
  }
  if (query.isError) return <ErrorState message={t.tab.loadError} onRetry={() => query.refetch()} />;

  const { status, events } = query.data;
  // Always read the calving from the latest data, so the profile dialog reflects what was just created
  const calvingForProfiles = calvingId !== null ? (events.find((e) => e.id === calvingId) ?? null) : null;

  return (
    <div className="space-y-5">
      {!canEdit && (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm font-medium text-amber-900">{t.tab.inactiveNote}</p>
      )}

      <BreedingStatusHeader status={status} />

      {canEdit && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {ACTIONS.map(({ kind, label, icon: Icon }) => (
            <Button
              key={kind}
              type="button"
              variant="outline"
              className="h-auto min-h-14 flex-col gap-1 rounded-2xl py-2.5 text-center whitespace-normal sm:flex-row sm:gap-2"
              onClick={() => setDialog({ kind, event: null })}
            >
              <Icon className="size-5 text-forest-700" />
              {label}
            </Button>
          ))}
        </div>
      )}

      <CalvesSection events={events} canEdit={canEdit} onCreateProfiles={(e) => setCalvingId(e.id)} />

      <section aria-label={t.timeline.title}>
        <h2 className="mb-3 font-heading text-xl font-semibold text-forest-900">{t.timeline.title}</h2>
        {events.length === 0 ? (
          <EmptyState icon={Baby} title={t.tab.emptyTitle} description={t.tab.emptyDescription} />
        ) : (
          <BreedingTimeline
            events={events}
            canEdit={canEdit}
            onEdit={(e) => setDialog({ kind: e.kind, event: e })}
            onDelete={setToDelete}
            onCreateProfiles={(e) => setCalvingId(e.id)}
          />
        )}
      </section>

      {dialog && (
        <BreedingEventDialog
          open
          onOpenChange={(o) => !o && setDialog(null)}
          cowId={cow.id}
          kind={dialog.kind}
          event={dialog.event}
          onSaved={(data, wasNew) => {
            // Right after a new calving, offer to create the calves' profiles
            if (wasNew && dialog.kind === 'CALVING') {
              const calving = newestCalving(data);
              if (calving) setCalvingId(calving.id);
            }
          }}
        />
      )}

      {calvingForProfiles && (
        <CalfProfilesDialog open onOpenChange={(o) => !o && setCalvingId(null)} cowId={cow.id} calving={calvingForProfiles} />
      )}

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={t.deleteDialog.title}
        description={t.deleteDialog.description + (toDelete?.kind === 'CALVING' ? t.deleteDialog.calvingExtra : '')}
        confirmLabel={t.deleteDialog.confirm}
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete)}
      />
    </div>
  );
}
