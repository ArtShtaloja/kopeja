import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { mortalitySchema, sq, todayIso, type FlockDTO, type MortalityValues } from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { keys } from '@/lib/queries';
import { CountInput } from './CountInput';
import { MORTALITY_CAUSES, birdCount } from './flockUtils';

interface Props {
  flock: FlockDTO;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const empty = (): MortalityValues => ({ date: todayIso(), count: Number.NaN, cause: '' });

export function MortalityDialog({ flock, open, onOpenChange }: Props) {
  const qc = useQueryClient();
  const form = useForm<MortalityValues>({ resolver: zodResolver(mortalitySchema), defaultValues: empty() });
  const { control, register, handleSubmit, setError, setValue, watch, reset, formState } = form;
  const { errors } = formState;
  const cause = watch('cause');

  const add = useMutation({
    mutationFn: (v: MortalityValues) => api.post<FlockDTO>(`/flocks/${flock.id}/mortality`, v),
    onSuccess: (updated, v) => {
      qc.setQueryData(keys.flock(flock.id), updated);
      void qc.invalidateQueries({ queryKey: keys.mortality(flock.id) });
      void qc.invalidateQueries({ queryKey: keys.flocks });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      toast.success(sq.flocks.mortality.dialog.saved(birdCount(v.count), updated.currentCount));
      reset(empty());
      onOpenChange(false);
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (add.isPending) return;
        if (!o) reset(empty());
        onOpenChange(o);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{sq.flocks.mortality.dialog.title}</DialogTitle>
          <DialogDescription>
            {sq.flocks.mortality.dialog.description(birdCount(flock.currentCount))}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit((v) => add.mutate(v))} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={sq.flocks.mortality.dialog.date} htmlFor="m-date" required error={errors.date?.message}>
              <Controller
                control={control}
                name="date"
                render={({ field }) => (
                  <DateInput id="m-date" value={field.value} onChange={field.onChange} onBlur={field.onBlur} max={todayIso()} invalid={!!errors.date} />
                )}
              />
            </FormField>
            <FormField label={sq.flocks.mortality.dialog.count.label} htmlFor="m-count" required error={errors.count?.message}>
              <Controller
                control={control}
                name="count"
                render={({ field }) => (
                  <CountInput id="m-count" value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={!!errors.count} placeholder={sq.flocks.mortality.dialog.count.placeholder} />
                )}
              />
            </FormField>
          </div>

          <FormField label={sq.flocks.mortality.dialog.cause.label} htmlFor="m-cause" error={errors.cause?.message}>
            <Input id="m-cause" autoComplete="off" placeholder={sq.flocks.mortality.dialog.cause.placeholder} {...register('cause')} />
            <div className="flex flex-wrap gap-2 pt-1.5">
              {MORTALITY_CAUSES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setValue('cause', c, { shouldValidate: true })}
                  aria-pressed={cause === c}
                  className={`min-h-9 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none ${
                    cause === c
                      ? 'border-forest-700 bg-forest-700 text-cream-100'
                      : 'border-input bg-card text-forest-900 hover:bg-forest-50'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </FormField>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" size="lg" disabled={add.isPending} onClick={() => onOpenChange(false)}>
              {sq.flocks.mortality.dialog.cancel}
            </Button>
            <Button type="submit" size="lg" disabled={add.isPending}>
              {add.isPending && <Loader2 className="animate-spin" />}
              {sq.flocks.mortality.dialog.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
