import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { feedingPlanSchema, sq, type FeedingPlanDTO, type FeedingPlanValues } from '@kopeja/shared';
import { FormField } from '@/components/shared/FormField';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { useFeedTypes } from '@/lib/queries';
import { DecimalInput } from './DecimalInput';
import { fmtGrams, useInvalidateFeeding } from './feedingUtils';

const t = sq.feeding;

/** The form works with the schema's input type (ids are coerced by zod when the form is submitted). */
type FormInput = z.input<typeof feedingPlanSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Set when editing an existing plan. */
  plan?: FeedingPlanDTO;
  onSaved?: (plan: FeedingPlanDTO) => void;
}

function defaults(plan?: FeedingPlanDTO): FormInput {
  if (!plan) return { name: '', species: 'COW', notes: '', items: [{ feedTypeId: 0, dailyAmount: Number.NaN }] };
  return {
    name: plan.name,
    species: plan.species,
    notes: plan.notes ?? '',
    items: plan.items.map((i) => ({ feedTypeId: i.feedTypeId, dailyAmount: i.dailyAmount })),
  };
}

/** Create or edit a feeding plan: name, species, and a list of feeds with daily amounts. */
export function PlanEditorDialog({ open, onOpenChange, plan, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        {/* Mounted only while open, so the form starts fresh every time. */}
        <EditorForm plan={plan} onClose={() => onOpenChange(false)} onSaved={onSaved} />
      </DialogContent>
    </Dialog>
  );
}

function EditorForm({ plan, onClose, onSaved }: { plan?: FeedingPlanDTO; onClose: () => void; onSaved?: (p: FeedingPlanDTO) => void }) {
  const invalidate = useInvalidateFeeding();
  const feedTypes = useFeedTypes();
  const form = useForm<FormInput, unknown, FeedingPlanValues>({ resolver: zodResolver(feedingPlanSchema), defaultValues: defaults(plan) });
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = form;
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const species = useWatch({ control, name: 'species' });
  const items = useWatch({ control, name: 'items' });
  const speciesLocked = !!plan && plan.assignedCount > 0;

  const save = useMutation({
    mutationFn: (v: FeedingPlanValues) =>
      plan ? api.put<FeedingPlanDTO>(`/feeding/plans/${plan.id}`, v) : api.post<FeedingPlanDTO>('/feeding/plans', v),
    onSuccess: (saved) => {
      toast.success(plan ? t.editor.updated : t.editor.created);
      invalidate();
      onSaved?.(saved);
      onClose();
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  const used = new Set((items ?? []).map((i) => Number(i.feedTypeId)));
  const noFeedTypes = feedTypes.isSuccess && feedTypes.data.length === 0;
  const itemsError = typeof errors.items?.message === 'string' ? errors.items.message : (errors.items as { root?: { message?: string } } | undefined)?.root?.message;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{plan ? t.editor.editTitle : t.editor.createTitle}</DialogTitle>
        <DialogDescription>{t.editor.description}</DialogDescription>
      </DialogHeader>
      <form noValidate onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-5">
        <FormField label={t.editor.name} htmlFor="plan-name" required error={errors.name?.message}>
          <Input id="plan-name" autoComplete="off" placeholder={t.editor.namePlaceholder} aria-invalid={!!errors.name} {...register('name')} />
        </FormField>

        <FormField label={t.editor.species} error={errors.species?.message} hint={speciesLocked ? t.editor.speciesLocked : undefined}>
          <Controller
            control={control}
            name="species"
            render={({ field }) => (
              <SegmentedChoice
                aria-label={t.editor.species}
                value={field.value}
                onChange={field.onChange}
                disabled={speciesLocked}
                options={[
                  { value: 'COW', label: t.species.COW },
                  { value: 'CHICKEN', label: t.species.CHICKEN },
                ]}
              />
            )}
          />
        </FormField>

        <fieldset className="space-y-3">
          <legend className="mb-1 text-sm font-semibold text-forest-900">
            {t.editor.items}
            <span className="ml-0.5 text-destructive">*</span>
          </legend>

          {feedTypes.isPending && <Skeleton className="h-24 rounded-2xl" />}
          {noFeedTypes && (
            <p className="rounded-2xl border border-dashed bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
              {t.editor.noFeedTypes}{' '}
              <Link to="/cilesimet" className="font-semibold text-forest-700 underline underline-offset-2">
                {t.editor.noFeedTypesLink}
              </Link>
              .
            </p>
          )}

          {fields.map((field, index) => {
            const rowErrors = errors.items?.[index];
            const amount = items?.[index]?.dailyAmount;
            return (
              <div key={field.id} className="space-y-2 rounded-2xl border bg-muted/30 p-3">
                <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
                  <FormField
                    label={t.editor.feed}
                    htmlFor={`item-feed-${index}`}
                    error={rowErrors?.feedTypeId ? (Number(items?.[index]?.feedTypeId) ? rowErrors.feedTypeId.message : t.editor.selectFeed) : undefined}
                  >
                    <Controller
                      control={control}
                      name={`items.${index}.feedTypeId`}
                      render={({ field: f }) => (
                        <Select value={Number(f.value) ? String(f.value) : ''} onValueChange={(v) => f.onChange(Number(v))}>
                          <SelectTrigger id={`item-feed-${index}`} className="w-full" aria-invalid={!!rowErrors?.feedTypeId}>
                            <SelectValue placeholder={t.editor.selectFeed} />
                          </SelectTrigger>
                          <SelectContent>
                            {(feedTypes.data ?? []).map((ft) => (
                              <SelectItem key={ft.id} value={String(ft.id)} disabled={used.has(ft.id) && Number(f.value) !== ft.id}>
                                {ft.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </FormField>
                  <FormField
                    label={species === 'CHICKEN' ? t.editor.amountChicken : t.editor.amountCow}
                    htmlFor={`item-amount-${index}`}
                    error={rowErrors?.dailyAmount?.message}
                  >
                    <Controller
                      control={control}
                      name={`items.${index}.dailyAmount`}
                      render={({ field: f }) => (
                        <DecimalInput
                          id={`item-amount-${index}`}
                          value={f.value}
                          onChange={f.onChange}
                          onBlur={f.onBlur}
                          invalid={!!rowErrors?.dailyAmount}
                          suffix="kg"
                          placeholder={species === 'CHICKEN' ? '0,115' : '7'}
                        />
                      )}
                    />
                  </FormField>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    {species === 'CHICKEN' && Number.isFinite(amount) && amount > 0 ? t.editor.gramsLive(fmtGrams(amount).replace(' g', '')) : ''}
                  </p>
                  {fields.length > 1 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)} className="text-destructive hover:text-destructive">
                      <Trash2 /> {t.editor.removeFeed}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}

          {itemsError && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {itemsError}
            </p>
          )}
          <Button type="button" variant="outline" onClick={() => append({ feedTypeId: 0, dailyAmount: Number.NaN })}>
            <Plus /> {t.editor.addFeed}
          </Button>
        </fieldset>

        <FormField label={t.editor.notes} htmlFor="plan-notes" error={errors.notes?.message}>
          <Textarea id="plan-notes" rows={2} placeholder={t.editor.notesPlaceholder} {...register('notes')} />
        </FormField>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
            {t.common.cancel}
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {save.isPending ? t.common.saving : t.common.save}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
