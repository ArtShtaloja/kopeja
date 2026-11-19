import { useEffect, useState, type MutableRefObject } from 'react';
import { Controller, useFormContext, type UseFormReturn } from 'react-hook-form';
import { addDays, isValidIsoDate, sq, todayIso, type HealthRecordFormValues } from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { FormField } from '@/components/shared/FormField';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useHealthVets, useVaccineTemplates } from '@/lib/queries';
import { MoneyInput } from '@/pages/cows/MoneyInput';

const t = sq.health;
const OTHER = '__other__';
const NONE = '__none__';

/** Text input for a vet's name with suggestions from names used before. */
export function VetInput({ id, ...props }: { id: string } & React.ComponentProps<typeof Input>) {
  const vets = useHealthVets();
  return (
    <>
      <Input id={id} list="health-vets" autoComplete="off" placeholder={t.field.vetPlaceholder} {...props} />
      <datalist id="health-vets">
        {(vets.data ?? []).map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
    </>
  );
}

interface Props {
  species: 'COW' | 'CHICKEN';
  /** Set to true when the user typed the next-due date by hand, so it is no longer auto-filled. */
  nextDueTouched: MutableRefObject<boolean>;
  saveAsTemplate: boolean;
  onSaveAsTemplateChange: (v: boolean) => void;
  costLabel?: string;
  idPrefix?: string;
}

/**
 * Vaccine fields shared by the single-record dialog and the bulk vaccination dialog (both forms use
 * the same field names). Choosing a saved vaccine fills the next due date from its repeat interval.
 */
export function VaccineFields({
  species,
  nextDueTouched,
  saveAsTemplate,
  onSaveAsTemplateChange,
  costLabel = t.field.cost,
  idPrefix = '',
}: Props) {
  const form = useFormContext() as unknown as UseFormReturn<HealthRecordFormValues>;
  const {
    control,
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;
  const templatesQuery = useVaccineTemplates();
  const templates = (templatesQuery.data ?? []).filter((x) => x.species === species);

  const recordDate = watch('recordDate');
  const templateId = watch('vaccineTemplateId');
  const name = watch('vaccineName');
  const template = templates.find((x) => x.id === templateId);

  // "Other" is an explicit choice (the name starts empty), or implied by a name that is not a saved vaccine.
  const [custom, setCustom] = useState(false);
  const choice = templateId ? String(templateId) : custom || name || templates.length === 0 ? OTHER : NONE;

  // Fill the next due date from the template's repeat interval, unless the user typed it by hand.
  const interval = template?.repeatIntervalDays ?? null;
  useEffect(() => {
    if (nextDueTouched.current || !interval || !isValidIsoDate(recordDate)) return;
    setValue('nextDueDate', addDays(recordDate, interval), { shouldDirty: true });
  }, [recordDate, interval, nextDueTouched, setValue]);

  // Name in a prefilled template can arrive before the template list: keep the name in sync.
  useEffect(() => {
    if (template && name !== template.name) setValue('vaccineName', template.name);
  }, [template, name, setValue]);

  function choose(v: string) {
    nextDueTouched.current = false;
    if (v === OTHER || v === NONE) {
      setCustom(v === OTHER);
      setValue('vaccineTemplateId', null, { shouldDirty: true });
      setValue('vaccineName', '', { shouldDirty: true });
      return;
    }
    const picked = templates.find((x) => String(x.id) === v);
    if (!picked) return;
    setCustom(false);
    setValue('vaccineTemplateId', picked.id, { shouldDirty: true });
    setValue('vaccineName', picked.name, { shouldDirty: true, shouldValidate: true });
  }

  return (
    <div className="space-y-5">
      <FormField
        label={t.field.vaccine}
        htmlFor={`${idPrefix}vaccine`}
        required
        error={errors.vaccineName?.message ?? errors.vaccineTemplateId?.message}
        hint={templates.length === 0 && !templatesQuery.isPending ? t.field.vaccineNone : undefined}
      >
        <Select value={choice} onValueChange={choose}>
          <SelectTrigger id={`${idPrefix}vaccine`} className="w-full" aria-invalid={!!errors.vaccineName}>
            <SelectValue placeholder={t.field.vaccineChoose} />
          </SelectTrigger>
          <SelectContent>
            {choice === NONE && (
              <SelectItem value={NONE} disabled>
                {t.field.vaccineChoose}
              </SelectItem>
            )}
            {templates.map((x) => (
              <SelectItem key={x.id} value={String(x.id)}>
                {x.name}
                {x.repeatIntervalDays ? ` · çdo ${x.repeatIntervalDays} ditë` : ''}
              </SelectItem>
            ))}
            <SelectItem value={OTHER}>{t.field.vaccineOther}</SelectItem>
          </SelectContent>
        </Select>
      </FormField>

      {choice === OTHER && (
        <div className="space-y-3">
          <FormField label={t.field.vaccineName} htmlFor={`${idPrefix}vaccineName`} required error={errors.vaccineName?.message}>
            <Input
              id={`${idPrefix}vaccineName`}
              placeholder={t.field.vaccineNamePlaceholder}
              autoComplete="off"
              aria-invalid={!!errors.vaccineName}
              {...register('vaccineName')}
            />
          </FormField>
          <label className="flex cursor-pointer items-start gap-3 text-sm font-medium text-forest-900">
            <Checkbox
              checked={saveAsTemplate}
              onCheckedChange={(v) => onSaveAsTemplateChange(v === true)}
              className="mt-0.5 size-5"
            />
            <span>
              {t.field.saveAsTemplate}
              <span className="block text-xs font-normal text-muted-foreground">{t.field.saveAsTemplateHint}</span>
            </span>
          </label>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={t.field.dateGiven} htmlFor={`${idPrefix}recordDate`} required error={errors.recordDate?.message}>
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
        <FormField
          label={t.field.nextDue}
          htmlFor={`${idPrefix}nextDueDate`}
          error={errors.nextDueDate?.message}
          hint={interval && !nextDueTouched.current ? t.field.nextDueFilled(interval) : t.field.nextDueHint}
        >
          <Controller
            control={control}
            name="nextDueDate"
            render={({ field }) => (
              <DateInput
                id={`${idPrefix}nextDueDate`}
                value={field.value}
                onChange={(v) => {
                  nextDueTouched.current = true;
                  field.onChange(v);
                }}
                onBlur={field.onBlur}
                invalid={!!errors.nextDueDate}
              />
            )}
          />
        </FormField>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={t.field.dose} htmlFor={`${idPrefix}dose`} error={errors.dose?.message}>
          <Input id={`${idPrefix}dose`} placeholder={t.field.dosePlaceholder} autoComplete="off" {...register('dose')} />
        </FormField>
        <FormField label={t.field.batch} htmlFor={`${idPrefix}batch`} error={errors.batchNumber?.message}>
          <Input id={`${idPrefix}batch`} autoComplete="off" {...register('batchNumber')} />
        </FormField>
        <FormField label={t.field.givenBy} htmlFor={`${idPrefix}vet`} error={errors.vetName?.message}>
          <VetInput id={`${idPrefix}vet`} {...register('vetName')} />
        </FormField>
        <FormField label={costLabel} htmlFor={`${idPrefix}cost`} error={errors.cost?.message}>
          <MoneyInput id={`${idPrefix}cost`} aria-invalid={!!errors.cost} {...register('cost')} />
        </FormField>
      </div>

      <FormField label={t.field.notes} htmlFor={`${idPrefix}notes`} error={errors.notes?.message}>
        <Textarea id={`${idPrefix}notes`} rows={3} {...register('notes')} />
      </FormField>
    </div>
  );
}
