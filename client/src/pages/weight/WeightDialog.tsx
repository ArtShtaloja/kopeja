import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { sq, todayIso, weightSchema, type WeightDTO, type WeightSeriesDTO, type WeightValues } from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { keys } from '@/lib/queries';
import { DecimalInput } from '@/pages/milk/DecimalInput';

const t = sq.weight.dialog;

interface Props {
  cowId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Set to edit an existing weighing. */
  record?: WeightDTO | null;
}

const emptyValues = (): WeightValues => ({ weighDate: todayIso(), weightKg: Number.NaN, isEstimated: false, notes: '' });

export function WeightDialog({ cowId, open, onOpenChange, record }: Props) {
  const qc = useQueryClient();
  const form = useForm<WeightValues>({ resolver: zodResolver(weightSchema), defaultValues: emptyValues() });
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = form;

  useEffect(() => {
    if (!open) return;
    reset(
      record
        ? { weighDate: record.weighDate, weightKg: record.weightKg, isEstimated: record.isEstimated, notes: record.notes ?? '' }
        : emptyValues(),
    );
  }, [open, record, reset]);

  const save = useMutation({
    mutationFn: (values: WeightValues) =>
      record ? api.put<WeightSeriesDTO>(`/weights/${record.id}`, values) : api.post<WeightSeriesDTO>(`/weights/cow/${cowId}`, values),
    onSuccess: (series) => {
      qc.setQueryData(keys.weights(cowId), series);
      void qc.invalidateQueries({ queryKey: keys.cowEvents(cowId) });
      toast.success(t.saved);
      onOpenChange(false);
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !save.isPending && onOpenChange(o)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{record ? t.editTitle : t.addTitle}</DialogTitle>
          <DialogDescription>{t.description}</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-4">
          <FormField label={t.date} htmlFor="weigh-date" required error={errors.weighDate?.message}>
            <Controller
              control={control}
              name="weighDate"
              render={({ field }) => (
                <DateInput id="weigh-date" value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={!!errors.weighDate} max={todayIso()} />
              )}
            />
          </FormField>
          <FormField label={t.kg} htmlFor="weigh-kg" required error={errors.weightKg?.message}>
            <Controller
              control={control}
              name="weightKg"
              render={({ field }) => (
                <DecimalInput
                  id="weigh-kg"
                  placeholder={t.kgPlaceholder}
                  value={field.value}
                  onChange={(v) => field.onChange(v)}
                  onBlur={field.onBlur}
                  aria-invalid={!!errors.weightKg || undefined}
                  className="h-12 text-lg font-semibold md:text-lg"
                />
              )}
            />
          </FormField>
          <Controller
            control={control}
            name="isEstimated"
            render={({ field }) => (
              <label className="flex cursor-pointer items-center gap-3 py-1 text-[0.95rem] font-medium text-forest-900">
                <Checkbox checked={!!field.value} onCheckedChange={(v) => field.onChange(v === true)} className="size-5" />
                {t.estimated}
              </label>
            )}
          />
          <FormField label={t.notes} htmlFor="weigh-notes" error={errors.notes?.message}>
            <Input id="weigh-notes" {...register('notes')} />
          </FormField>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
              {t.cancel}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" />}
              {save.isPending ? t.saving : t.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
