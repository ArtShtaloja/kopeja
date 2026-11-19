import { useEffect, useState } from 'react';
import { Controller, useFormContext, type UseFormReturn } from 'react-hook-form';
import {
  formatDate,
  sq,
  todayIso,
  withdrawalUntil,
  type HealthRecordFormValues,
  type WithdrawalProduct,
} from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { FormField } from '@/components/shared/FormField';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MoneyInput } from '@/pages/cows/MoneyInput';
import { VetInput } from './VaccineFields';

const t = sq.health;

/** "" -> null (no withdrawal), "7" -> 7, anything else -> NaN (validation then asks for a number). */
function parseDays(text: string): number | null {
  const raw = text.trim();
  if (raw === '') return null;
  return /^\d+$/.test(raw) ? Number(raw) : Number.NaN;
}

/** Whole-number days; empty means "no withdrawal" (null). Keeps exactly what the user typed. */
function DaysInput({ id, value, onChange, invalid }: { id: string; value: number | null; onChange: (v: number | null) => void; invalid: boolean }) {
  const [text, setText] = useState(value === null || Number.isNaN(value) ? '' : String(value));
  // Follow external changes (editing another record, form reset) without fighting the user's typing.
  useEffect(() => {
    const parsed = parseDays(text);
    const same = parsed === value || (Number.isNaN(parsed) && typeof value === 'number' && Number.isNaN(value));
    if (!same) setText(value === null || Number.isNaN(value) ? '' : String(value));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="relative">
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        placeholder="0"
        aria-invalid={invalid || undefined}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parseDays(e.target.value));
        }}
        className="pr-14"
      />
      <span className="pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center text-sm font-semibold text-muted-foreground">
        {t.field.days}
      </span>
    </div>
  );
}

interface Props {
  /** Cows have milk + meat withdrawal; flocks have eggs + meat withdrawal. */
  isCow: boolean;
  idPrefix?: string;
}

/** Treatment and vet visit fields, including the withdrawal period with a live "do not sell until" sentence. */
export function TreatmentFields({ isCow, idPrefix = '' }: Props) {
  const form = useFormContext() as unknown as UseFormReturn<HealthRecordFormValues>;
  const {
    control,
    register,
    watch,
    formState: { errors },
  } = form;
  const recordDate = watch('recordDate');
  const milk = watch('withdrawalMilkDays');
  const eggs = watch('withdrawalEggsDays');
  const meat = watch('withdrawalMeatDays');

  const sentences: string[] = [];
  const add = (product: WithdrawalProduct, days: number | null) => {
    const until = typeof days === 'number' && Number.isFinite(days) ? withdrawalUntil(recordDate, days) : null;
    if (until) sentences.push(t.withdrawalSentence[product](formatDate(until)));
  };
  if (isCow) add('MILK', milk);
  else add('EGGS', eggs);
  add('MEAT', meat);

  const dayField = (name: 'withdrawalMilkDays' | 'withdrawalEggsDays' | 'withdrawalMeatDays', label: string) => (
    <FormField label={label} htmlFor={`${idPrefix}${name}`} error={errors[name]?.message}>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <DaysInput id={`${idPrefix}${name}`} value={field.value} onChange={field.onChange} invalid={!!errors[name]} />
        )}
      />
    </FormField>
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={t.field.date} htmlFor={`${idPrefix}recordDate`} required error={errors.recordDate?.message}>
          <Controller
            control={control}
            name="recordDate"
            render={({ field }) => (
              <DateInput
                id={`${idPrefix}recordDate`}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errors.recordDate}
                max={todayIso()}
              />
            )}
          />
        </FormField>
        <FormField label={t.field.vet} htmlFor={`${idPrefix}vet`} error={errors.vetName?.message}>
          <VetInput id={`${idPrefix}vet`} {...register('vetName')} />
        </FormField>
      </div>

      <FormField label={t.field.diagnosis} htmlFor={`${idPrefix}diagnosis`} required error={errors.diagnosis?.message}>
        <Input
          id={`${idPrefix}diagnosis`}
          placeholder={t.field.diagnosisPlaceholder}
          autoComplete="off"
          aria-invalid={!!errors.diagnosis}
          {...register('diagnosis')}
        />
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={t.field.treatment} htmlFor={`${idPrefix}treatment`} error={errors.treatment?.message}>
          <Input id={`${idPrefix}treatment`} placeholder={t.field.treatmentPlaceholder} autoComplete="off" {...register('treatment')} />
        </FormField>
        <FormField label={t.field.medicine} htmlFor={`${idPrefix}medicine`} error={errors.medicine?.message}>
          <Input id={`${idPrefix}medicine`} autoComplete="off" {...register('medicine')} />
        </FormField>
        <FormField label={t.field.dose} htmlFor={`${idPrefix}dose`} error={errors.dose?.message}>
          <Input id={`${idPrefix}dose`} placeholder={t.field.dosePlaceholder} autoComplete="off" {...register('dose')} />
        </FormField>
        <FormField label={t.field.duration} htmlFor={`${idPrefix}duration`} error={errors.duration?.message}>
          <Input id={`${idPrefix}duration`} placeholder={t.field.durationPlaceholder} autoComplete="off" {...register('duration')} />
        </FormField>
        <FormField label={t.field.cost} htmlFor={`${idPrefix}cost`} error={errors.cost?.message}>
          <MoneyInput id={`${idPrefix}cost`} aria-invalid={!!errors.cost} {...register('cost')} />
        </FormField>
      </div>

      <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50/60 p-4">
        <div>
          <p className="text-sm font-semibold text-red-900">{t.field.withdrawal}</p>
          <p className="text-xs text-red-900/70">{t.field.withdrawalHint}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {isCow ? dayField('withdrawalMilkDays', t.field.withdrawalMilkDays) : dayField('withdrawalEggsDays', t.field.withdrawalEggsDays)}
          {dayField('withdrawalMeatDays', t.field.withdrawalMeatDays)}
        </div>
        {sentences.length > 0 && (
          <ul className="space-y-1" aria-live="polite">
            {sentences.map((s) => (
              <li key={s} className="text-sm font-semibold text-red-800">
                {s}
              </li>
            ))}
          </ul>
        )}
      </div>

      <FormField label={t.field.notes} htmlFor={`${idPrefix}notes`} error={errors.notes?.message}>
        <Textarea id={`${idPrefix}notes`} rows={3} {...register('notes')} />
      </FormField>
    </div>
  );
}
