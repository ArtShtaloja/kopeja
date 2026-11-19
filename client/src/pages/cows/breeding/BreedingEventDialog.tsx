import { useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  CALVING_OUTCOME_LABELS,
  CHECK_RESULT_LABELS,
  INSEMINATION_TYPE_LABELS,
  SEX_LABELS,
  breedingEventSchema,
  sq,
  todayIso,
  toOptions,
  type BreedingEventDTO,
  type BreedingEventValues,
  type BreedingKind,
  type CowBreedingDTO,
} from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { FormField } from '@/components/shared/FormField';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { moneyToText } from '../cowFormUtils';
import { MoneyInput } from '../MoneyInput';
import { BullPicker, type BullRef } from './BullPicker';
import { applyBreedingResult } from './breedingUtils';

const t = sq.breeding.form;

export interface BreedingEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cowId: number;
  /** The kind of a new event, or the kind of the event being edited. */
  kind: BreedingKind;
  /** Event to edit (the kind cannot be changed). */
  event?: BreedingEventDTO | null;
  /** Called with the fresh breeding data after saving. */
  onSaved?: (data: CowBreedingDTO, wasNew: boolean) => void;
}

function emptyValues(kind: BreedingKind): BreedingEventValues {
  return {
    kind,
    eventDate: todayIso(),
    notes: '',
    inseminationType: kind === 'INSEMINATION' ? 'ARTIFICIAL' : null,
    bullId: null,
    bullName: '',
    semenCode: '',
    technician: '',
    cost: '',
    checkResult: null,
    calvingOutcome: kind === 'CALVING' ? 'NORMAL' : null,
    calves: kind === 'CALVING' ? [{ sex: 'FEMALE', bornAlive: true }] : [],
  };
}

function toValues(e: BreedingEventDTO): BreedingEventValues {
  // Calves that already have a profile come first: the server keeps them and only edits the rest.
  const calves = [...e.calves].sort((a, b) => Number(!!b.cow) - Number(!!a.cow)).map((c) => ({ sex: c.sex, bornAlive: c.bornAlive }));
  return {
    kind: e.kind,
    eventDate: e.eventDate,
    notes: e.notes ?? '',
    inseminationType: e.inseminationType,
    bullId: e.bull?.id ?? null,
    bullName: e.bullName ?? '',
    semenCode: e.semenCode ?? '',
    technician: e.technician ?? '',
    cost: moneyToText(e.cost),
    checkResult: e.checkResult,
    calvingOutcome: e.calvingOutcome,
    calves,
  };
}

export function BreedingEventDialog(props: BreedingEventDialogProps) {
  const { open, onOpenChange, kind, event } = props;
  const title = event ? t.titleEdit[kind] : t.titleNew[kind];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{t.description}</DialogDescription>
        </DialogHeader>
        {/* Mounted fresh every time the dialog opens, so it always starts clean. */}
        <EventForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function EventForm({ onOpenChange, cowId, kind, event, onSaved }: BreedingEventDialogProps) {
  const qc = useQueryClient();
  const [bull, setBull] = useState<BullRef | null>(event?.bull ?? null);
  const lockedCalves = event ? event.calves.filter((c) => c.cow).length : 0;

  const form = useForm<BreedingEventValues>({
    resolver: zodResolver(breedingEventSchema),
    defaultValues: event ? toValues(event) : emptyValues(kind),
    mode: 'onTouched',
  });
  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = form;
  const calves = useFieldArray({ control, name: 'calves' });
  const bullName = watch('bullName');

  const save = useMutation({
    mutationFn: (values: BreedingEventValues) =>
      event
        ? api.put<CowBreedingDTO>(`/breeding/events/${event.id}`, values)
        : api.post<CowBreedingDTO>(`/breeding/cow/${cowId}/events`, values),
    onSuccess: (data) => {
      applyBreedingResult(qc, cowId, data);
      toast.success(event ? t.savedEdit : t.savedNew);
      onOpenChange(false);
      onSaved?.(data, !event);
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(
        (values) => save.mutate(values),
        () => toast.error(t.fixErrors),
      )}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-3">
        <FormField label={t.date} htmlFor="breeding-date" required error={errors.eventDate?.message}>
          <Controller
            control={control}
            name="eventDate"
            render={({ field }) => (
              <DateInput
                id="breeding-date"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errors.eventDate}
                max={todayIso()}
              />
            )}
          />
        </FormField>

        {kind === 'INSEMINATION' && (
          <>
            <FormField label={t.inseminationType} required error={errors.inseminationType?.message}>
              <Controller
                control={control}
                name="inseminationType"
                render={({ field }) => (
                  <SegmentedChoice
                    aria-label={t.inseminationType}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={toOptions(INSEMINATION_TYPE_LABELS)}
                  />
                )}
              />
            </FormField>

            <BullPicker
              selected={bull}
              bullName={bullName}
              error={errors.bullId?.message ?? errors.bullName?.message}
              onSelect={(b) => {
                setBull(b);
                setValue('bullId', b?.id ?? null, { shouldDirty: true });
              }}
              onBullNameChange={(n) => setValue('bullName', n, { shouldDirty: true })}
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label={t.semenCode} htmlFor="breeding-semen" error={errors.semenCode?.message}>
                <Input id="breeding-semen" autoComplete="off" placeholder={t.semenPlaceholder} {...register('semenCode')} />
              </FormField>
              <FormField label={t.technician} htmlFor="breeding-tech" error={errors.technician?.message}>
                <Input id="breeding-tech" autoComplete="off" {...register('technician')} />
              </FormField>
            </div>
            <FormField label={t.cost} htmlFor="breeding-cost" error={errors.cost?.message}>
              <MoneyInput id="breeding-cost" aria-invalid={!!errors.cost} {...register('cost')} />
            </FormField>
          </>
        )}

        {kind === 'PREGNANCY_CHECK' && (
          <FormField label={t.checkResult} required error={errors.checkResult?.message}>
            <Controller
              control={control}
              name="checkResult"
              render={({ field }) => (
                <SegmentedChoice
                  aria-label={t.checkResult}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  options={toOptions(CHECK_RESULT_LABELS)}
                />
              )}
            />
          </FormField>
        )}

        {kind === 'CALVING' && (
          <>
            <FormField label={t.calvingOutcome} required error={errors.calvingOutcome?.message}>
              <Controller
                control={control}
                name="calvingOutcome"
                render={({ field }) => (
                  <SegmentedChoice
                    aria-label={t.calvingOutcome}
                    columns="grid-cols-1 sm:grid-cols-3"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    options={toOptions(CALVING_OUTCOME_LABELS)}
                  />
                )}
              />
            </FormField>

            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-forest-900">{t.calves}</legend>
              <p className="text-xs text-muted-foreground">{t.calvesHint}</p>
              {calves.fields.map((f, i) => {
                const locked = i < lockedCalves;
                return (
                  <div key={f.id} className="space-y-3 rounded-2xl border bg-muted/30 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-forest-900">{t.calfN(i + 1)}</p>
                      {!locked && calves.fields.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`${t.removeCalf} ${i + 1}`}
                          onClick={() => calves.remove(i)}
                        >
                          <Trash2 className="text-destructive" />
                        </Button>
                      )}
                    </div>
                    {locked && <p className="text-xs font-medium text-muted-foreground">{t.calfHasProfile}</p>}
                    <Controller
                      control={control}
                      name={`calves.${i}.sex`}
                      render={({ field }) => (
                        <SegmentedChoice
                          aria-label={`${t.calfSex} ${i + 1}`}
                          value={field.value}
                          onChange={field.onChange}
                          disabled={locked}
                          options={toOptions(SEX_LABELS)}
                        />
                      )}
                    />
                    <Controller
                      control={control}
                      name={`calves.${i}.bornAlive`}
                      render={({ field }) => (
                        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm font-medium">
                          {t.bornAlive}
                          <Switch checked={field.value} onCheckedChange={field.onChange} disabled={locked} />
                        </label>
                      )}
                    />
                  </div>
                );
              })}
              {errors.calves?.message && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {errors.calves.message}
                </p>
              )}
              {errors.calves?.root?.message && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {errors.calves.root.message}
                </p>
              )}
              <Button
                type="button"
                variant="outline"
                disabled={calves.fields.length >= 4}
                onClick={() => calves.append({ sex: 'FEMALE', bornAlive: true })}
              >
                <Plus /> {t.addCalf}
              </Button>
            </fieldset>
          </>
        )}

        <FormField label={t.notes} htmlFor="breeding-notes" error={errors.notes?.message}>
          <Textarea id="breeding-notes" rows={3} placeholder={t.notesPlaceholder} {...register('notes')} />
        </FormField>
      </div>

      <DialogFooter className="gap-2 border-t px-6 py-4 sm:gap-2">
        <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)} disabled={save.isPending}>
          {t.cancel}
        </Button>
        <Button type="submit" size="lg" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {save.isPending ? t.saving : event ? t.saveChanges : t.save}
        </Button>
      </DialogFooter>
    </form>
  );
}
