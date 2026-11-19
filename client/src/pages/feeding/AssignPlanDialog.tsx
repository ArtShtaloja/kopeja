import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  CATEGORY_LABELS,
  COW_CATEGORIES,
  assignPlanSchema,
  sq,
  todayIso,
  type AssignMode,
  type CowCategory,
  type FeedingPlanDTO,
  type Paged,
  type CowListItem,
} from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { FormField } from '@/components/shared/FormField';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { useFeedingPlans, useFlockList, useLists } from '@/lib/queries';
import { CowMultiPicker, type PickedCow } from './CowMultiPicker';
import { useInvalidateFeeding } from './feedingUtils';

const t = sq.feeding;

export interface AssignAnimal {
  kind: 'cow' | 'flock';
  id: number;
  label: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Preselected plan (from a plan card). */
  plan?: FeedingPlanDTO;
  /** One animal (from its Ushqimi tab): then only this animal is the target. */
  animal?: AssignAnimal;
  onDone?: () => void;
}

export function AssignPlanDialog({ open, onOpenChange, plan, animal, onDone }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        {/* Mounted only while open, so every opening starts with a clean selection. */}
        <AssignForm plan={plan} animal={animal} onClose={() => onOpenChange(false)} onDone={onDone} />
      </DialogContent>
    </Dialog>
  );
}

interface AssignResult {
  assigned: number;
  unchanged: number;
  skippedInactive: number;
}

function AssignForm({ plan, animal, onClose, onDone }: Omit<Props, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const invalidate = useInvalidateFeeding();
  const plans = useFeedingPlans();
  const lists = useLists();
  const flocks = useFlockList({ status: 'ACTIVE', pageSize: 100 });

  const [planId, setPlanId] = useState<number | null>(plan?.id ?? null);
  const [mode, setMode] = useState<AssignMode>(animal ? (animal.kind === 'cow' ? 'COWS' : 'FLOCKS') : 'COWS');
  const [cows, setCows] = useState<PickedCow[]>(animal?.kind === 'cow' ? [{ id: animal.id, label: animal.label }] : []);
  const [category, setCategory] = useState<CowCategory | null>(null);
  const [locationId, setLocationId] = useState<number | null>(null);
  const [flockIds, setFlockIds] = useState<number[]>(animal?.kind === 'flock' ? [animal.id] : []);
  const [startDate, setStartDate] = useState(todayIso());
  const [errors, setErrors] = useState<Record<string, string>>({});

  const fixedSpecies = animal ? (animal.kind === 'cow' ? 'COW' : 'CHICKEN') : plan?.species;
  const selectable = (plans.data ?? []).filter((p) => !p.archived && (!fixedSpecies || p.species === fixedSpecies));
  const chosen = plan ?? (plans.data ?? []).find((p) => p.id === planId) ?? null;
  const species = fixedSpecies ?? chosen?.species ?? null;
  const effectiveMode: AssignMode = species === 'CHICKEN' ? 'FLOCKS' : mode === 'FLOCKS' ? 'COWS' : mode;

  // "How many cows will this reach?" for category / stall targets (active cows only)
  const wantsPreview = species === 'COW' && ((effectiveMode === 'CATEGORY' && category) || (effectiveMode === 'LOCATION' && locationId));
  const preview = useQuery({
    queryKey: ['cows', 'assign-preview', effectiveMode, category, locationId],
    queryFn: () =>
      api.get<Paged<CowListItem>>('/cows', {
        status: 'ACTIVE',
        pageSize: 1,
        category: effectiveMode === 'CATEGORY' ? category : undefined,
        locationId: effectiveMode === 'LOCATION' ? locationId : undefined,
      }),
    enabled: !!wantsPreview,
  });

  const submit = useMutation({
    mutationFn: (body: unknown) => api.post<AssignResult>('/feeding/assign', body),
    onSuccess: (res) => {
      toast.success(t.assign.result(res.assigned, res.unchanged, res.skippedInactive));
      invalidate();
      onDone?.();
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = {
      planId: chosen?.id ?? 0,
      mode: effectiveMode,
      cowIds: cows.map((c) => c.id),
      category,
      locationId,
      flockIds,
      startDate,
    };
    const parsed = assignPlanSchema.safeParse(body);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '_');
        if (!next[key]) next[key] = key === 'planId' ? t.assign.selectPlan : issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    submit.mutate(parsed.data);
  }

  const flockRows = (flocks.data?.items ?? []).filter((f) => f.currentCount > 0);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{animal ? t.assign.titleFor(animal.label) : plan ? `${t.assign.title}: ${plan.name}` : t.assign.title}</DialogTitle>
        <DialogDescription>{t.assign.description}</DialogDescription>
      </DialogHeader>

      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        {!plan && (
          <FormField label={t.assign.plan} htmlFor="assign-plan" required error={errors.planId}>
            <Select value={planId ? String(planId) : ''} onValueChange={(v) => setPlanId(Number(v))}>
              <SelectTrigger id="assign-plan" className="w-full" aria-invalid={!!errors.planId}>
                <SelectValue placeholder={t.assign.selectPlan} />
              </SelectTrigger>
              <SelectContent>
                {selectable.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.name} · {t.species[p.species]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {plans.isSuccess && selectable.length === 0 && <p className="mt-1.5 text-sm text-muted-foreground">{t.assign.noPlans}</p>}
          </FormField>
        )}

        {species && !animal && (
          <>
            {species === 'COW' && (
              <FormField label={t.assign.target}>
                <SegmentedChoice
                  aria-label={t.assign.target}
                  columns="grid-cols-1 sm:grid-cols-3"
                  value={effectiveMode}
                  onChange={setMode}
                  options={[
                    { value: 'COWS', label: t.assign.modeCows },
                    { value: 'CATEGORY', label: t.assign.modeCategory },
                    { value: 'LOCATION', label: t.assign.modeLocation },
                  ]}
                />
              </FormField>
            )}

            {effectiveMode === 'COWS' && (
              <FormField label={t.assign.cowsLabel} required error={errors.cowIds}>
                <CowMultiPicker value={cows} onChange={setCows} />
              </FormField>
            )}

            {effectiveMode === 'CATEGORY' && (
              <FormField label={t.assign.category} htmlFor="assign-category" required error={errors.category}>
                <Select value={category ?? ''} onValueChange={(v) => setCategory(v as CowCategory)}>
                  <SelectTrigger id="assign-category" className="w-full" aria-invalid={!!errors.category}>
                    <SelectValue placeholder={t.assign.selectCategory} />
                  </SelectTrigger>
                  <SelectContent>
                    {COW_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {CATEGORY_LABELS[c]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            )}

            {effectiveMode === 'LOCATION' && (
              <FormField label={t.assign.location} htmlFor="assign-location" required error={errors.locationId}>
                <Select value={locationId ? String(locationId) : ''} onValueChange={(v) => setLocationId(Number(v))}>
                  <SelectTrigger id="assign-location" className="w-full" aria-invalid={!!errors.locationId}>
                    <SelectValue placeholder={t.assign.selectLocation} />
                  </SelectTrigger>
                  <SelectContent>
                    {(lists.data?.locations ?? []).map((l) => (
                      <SelectItem key={l.id} value={String(l.id)}>
                        {l.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            )}

            {wantsPreview && preview.data && (
              <p className="rounded-2xl bg-forest-50 px-4 py-2.5 text-sm font-medium text-forest-800">
                {preview.data.total > 0 ? t.assign.previewCows(preview.data.total) : t.assign.previewNone}
              </p>
            )}

            {effectiveMode === 'FLOCKS' && (
              <FormField label={t.assign.flocksLabel} required error={errors.flockIds}>
                {flockRows.length === 0 && flocks.isSuccess ? (
                  <p className="text-sm text-muted-foreground">{t.assign.flocksEmpty}</p>
                ) : (
                  <ul className="space-y-2">
                    {flockRows.map((f) => {
                      const checked = flockIds.includes(f.id);
                      return (
                        <li key={f.id}>
                          <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border bg-card px-3.5 py-2 has-[:checked]:border-forest-500 has-[:checked]:bg-forest-50">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(v) => setFlockIds((ids) => (v === true ? [...ids, f.id] : ids.filter((x) => x !== f.id)))}
                              className="size-5"
                            />
                            <span className="min-w-0 flex-1 truncate font-medium">{f.name}</span>
                            <span className="shrink-0 text-sm text-muted-foreground">{t.assign.flockHens(f.currentCount)}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </FormField>
            )}
          </>
        )}

        <FormField label={t.assign.startDate} htmlFor="assign-start" required error={errors.startDate}>
          <DateInput id="assign-start" value={startDate} onChange={setStartDate} max={todayIso()} invalid={!!errors.startDate} />
        </FormField>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submit.isPending}>
            {t.common.cancel}
          </Button>
          <Button type="submit" disabled={submit.isPending || !species}>
            {submit.isPending && <Loader2 className="animate-spin" />}
            {submit.isPending ? t.assign.submitting : t.assign.submit}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

