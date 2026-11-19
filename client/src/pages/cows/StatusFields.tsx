import { Controller, useFormContext, type UseFormReturn } from 'react-hook-form';
import { STATUS_LABELS, todayIso, toOptions, type CowStatusValues } from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { FormField } from '@/components/shared/FormField';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Input } from '@/components/ui/input';
import { MoneyInput } from './MoneyInput';

/**
 * Status + (when not active) date, reason and sale price.
 * Works inside the cow form and the "change status" dialog: both have these four field names.
 */
export function StatusFields({ idPrefix = '' }: { idPrefix?: string }) {
  const form = useFormContext() as unknown as UseFormReturn<CowStatusValues>;
  const {
    control,
    register,
    watch,
    formState: { errors },
  } = form;
  const status = watch('status');

  return (
    <div className="space-y-5">
      <FormField label="Statusi" error={errors.status?.message}>
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <SegmentedChoice
              aria-label="Statusi"
              columns="grid-cols-2 sm:grid-cols-4"
              value={field.value}
              onChange={(v) => {
                field.onChange(v);
                // Offer today's date when leaving "active" for the first time
                if (v !== 'ACTIVE' && !form.getValues('statusDate')) form.setValue('statusDate', todayIso());
              }}
              options={toOptions(STATUS_LABELS)}
            />
          )}
        />
      </FormField>

      {status !== 'ACTIVE' && (
        <div className="space-y-5 rounded-2xl border border-earth-200 bg-earth-100/50 p-4">
          <p className="text-sm font-medium text-earth-800">
            Kur një lopë nuk është më aktive, ajo kalon në <strong>Arkivë</strong> (nuk fshihet kurrë).
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={status === 'SOLD' ? 'Data e shitjes' : status === 'DEAD' ? 'Data e ngordhjes' : 'Data e therjes'}
              htmlFor={`${idPrefix}statusDate`}
              required
              error={errors.statusDate?.message}
            >
              <Controller
                control={control}
                name="statusDate"
                render={({ field }) => (
                  <DateInput
                    id={`${idPrefix}statusDate`}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={!!errors.statusDate}
                    max={todayIso()}
                  />
                )}
              />
            </FormField>
            {status === 'SOLD' && (
              <FormField label="Çmimi i shitjes" htmlFor={`${idPrefix}salePrice`} error={errors.salePrice?.message}>
                <MoneyInput id={`${idPrefix}salePrice`} {...register('salePrice')} />
              </FormField>
            )}
          </div>
          <FormField label="Arsyeja" htmlFor={`${idPrefix}statusReason`} error={errors.statusReason?.message}>
            <Input
              id={`${idPrefix}statusReason`}
              placeholder={
                status === 'SOLD'
                  ? 'P.sh. shitur te blegtori…'
                  : status === 'DEAD'
                    ? 'P.sh. sëmundje, aksident…'
                    : 'P.sh. për mish, festë…'
              }
              {...register('statusReason')}
            />
          </FormField>
        </div>
      )}
    </div>
  );
}
