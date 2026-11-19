import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Archive, ArchiveRestore, MoreHorizontal, Pencil, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { sq, type AnimalRef, type FeedingPlanDTO } from '@kopeja/shared';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { AnimalAvatars } from './AnimalAvatars';
import { fmtGrams, fmtKg, fmtPrice, useInvalidateFeeding } from './feedingUtils';

const t = sq.feeding;

export type OverviewPlan = FeedingPlanDTO & { animals: AnimalRef[]; animalsTotal: number };

interface Props {
  plan: OverviewPlan;
  onEdit: (plan: OverviewPlan) => void;
  onAssign: (plan: OverviewPlan) => void;
}

/** One feeding plan: its feeds, who is on it, the cost, and the actions (edit / assign / archive / delete). */
export function PlanCard({ plan, onEdit, onAssign }: Props) {
  const invalidate = useInvalidateFeeding();
  const [confirm, setConfirm] = useState<'archive' | 'delete' | null>(null);

  const archive = useMutation({
    mutationFn: () => api.post(`/feeding/plans/${plan.id}/archive`),
    onSuccess: () => {
      toast.success(t.plans.archivedToast);
      invalidate();
      setConfirm(null);
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setConfirm(null);
    },
  });
  const restore = useMutation({
    mutationFn: () => api.post(`/feeding/plans/${plan.id}/restore`),
    onSuccess: () => {
      toast.success(t.plans.restoredToast);
      invalidate();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const remove = useMutation({
    mutationFn: () => api.delete(`/feeding/plans/${plan.id}`),
    onSuccess: () => {
      toast.success(t.plans.deletedToast);
      invalidate();
      setConfirm(null);
    },
    // The server explains when a plan has history and should be archived instead.
    onError: (err) => {
      toast.error(errorMessage(err));
      setConfirm(null);
    },
  });

  const chicken = plan.species === 'CHICKEN';
  const canDelete = plan.assignedCount === 0;

  return (
    <article className={`flex flex-col gap-4 rounded-3xl border bg-card p-5 shadow-soft ${plan.archived ? 'opacity-80' : ''}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-heading text-xl font-semibold text-forest-900">{plan.name}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="rounded-full border-forest-200 bg-forest-50 px-2.5 py-0.5 text-xs font-semibold text-forest-800">
              {t.species[plan.species]}
            </Badge>
            {plan.archived && (
              <Badge className="rounded-full border-transparent bg-stone-200 px-2.5 py-0.5 text-xs font-semibold text-stone-700">{t.plans.archivedBadge}</Badge>
            )}
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={t.plans.moreActions}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {plan.archived ? (
              <DropdownMenuItem className="py-2.5" onSelect={() => restore.mutate()}>
                <ArchiveRestore /> {t.plans.restore}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem className="py-2.5" onSelect={() => setConfirm('archive')}>
                <Archive /> {t.plans.archive}
              </DropdownMenuItem>
            )}
            {canDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="py-2.5 text-destructive focus:text-destructive" onSelect={() => setConfirm('delete')}>
                  <Trash2 /> {t.plans.delete}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {plan.notes && <p className="text-sm text-muted-foreground">{plan.notes}</p>}

      <section aria-label={t.plans.items}>
        <ul className="divide-y rounded-2xl border bg-muted/30">
          {plan.items.map((i) => (
            <li key={i.feedTypeId} className="flex items-baseline justify-between gap-3 px-3.5 py-2.5 text-sm">
              <span className="font-medium">{i.feedTypeName}</span>
              <span className="text-right font-semibold text-forest-900">
                {fmtKg(i.dailyAmount)}
                {chicken && (
                  <span className="ml-1.5 font-normal text-muted-foreground">
                    ({fmtGrams(i.dailyAmount)} {t.plans.perHen})
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
        {plan.dailyCostPerAnimal !== null && (
          <p className="mt-2 text-sm text-muted-foreground">
            {chicken ? t.plans.costPerHen : t.plans.costPerAnimal}: <strong className="text-foreground">{fmtPrice(plan.dailyCostPerAnimal)}</strong>
          </p>
        )}
      </section>

      {!plan.archived && (
        <section className="space-y-2">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <Users className="size-3.5" /> {t.plans.animalsTitle} · {plan.animalsTotal}
          </h4>
          <AnimalAvatars animals={plan.animals} total={plan.animalsTotal} />
        </section>
      )}

      {!plan.archived && (
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <Button onClick={() => onAssign(plan)} className="flex-1 sm:flex-none">
            <Users /> {t.plans.assign}
          </Button>
          <Button variant="outline" onClick={() => onEdit(plan)} className="flex-1 sm:flex-none">
            <Pencil /> {t.plans.edit}
          </Button>
        </div>
      )}
      {plan.archived && (
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <Button variant="outline" onClick={() => restore.mutate()} disabled={restore.isPending}>
            <ArchiveRestore /> {t.plans.restore}
          </Button>
          <Button variant="outline" onClick={() => onEdit(plan)}>
            <Pencil /> {t.plans.edit}
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={confirm === 'archive'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={t.plans.archiveTitle(plan.name)}
        description={t.plans.archiveText}
        confirmLabel={t.plans.archiveConfirm}
        destructive={false}
        loading={archive.isPending}
        onConfirm={() => archive.mutate()}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={t.plans.deleteTitle(plan.name)}
        description={t.plans.deleteText}
        confirmLabel={t.plans.delete}
        loading={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </article>
  );
}
