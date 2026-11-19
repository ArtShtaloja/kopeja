import { useState } from 'react';
import { Controller, FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  COW_PURPOSE_LABELS,
  CATEGORY_LABELS,
  ORIGIN_LABELS,
  SEX_LABELS,
  cowFormSchema,
  defaultSexForCategory,
  formatAge,
  isValidIsoDate,
  sq,
  todayIso,
  toOptions,
  type CowDetail,
  type CowFormValues,
  type ParentRef,
} from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { ErrorState } from '@/components/shared/ErrorState';
import { FormField } from '@/components/shared/FormField';
import { FormSection } from '@/components/shared/FormSection';
import { PageHeader } from '@/components/shared/PageHeader';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { keys, useCow, useLists } from '@/lib/queries';
import { cowToForm, emptyCowForm } from './cowFormUtils';
import { CowPhotoManager } from './CowPhotoManager';
import { MoneyInput } from './MoneyInput';
import { ParentField } from './ParentField';
import { PhotoPicker } from './PhotoPicker';
import { StatusFields } from './StatusFields';

const NONE = '__none__';

export default function CowFormPage() {
  const { id } = useParams();
  const cowId = id ? Number(id) : null;
  const isEdit = cowId !== null;
  usePageTitle(isEdit ? sq.cows.form.titleEdit : sq.cows.form.titleNew);

  const query = useCow(isEdit && Number.isInteger(cowId) ? cowId : null);

  if (!isEdit) return <CowForm />;
  if (query.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-72 rounded-3xl" />
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    );
  }
  if (query.isError) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    return (
      <ErrorState
        message={notFound ? sq.cows.form.notFound : sq.cows.form.loadError}
        onRetry={notFound ? undefined : () => query.refetch()}
      />
    );
  }
  return <CowForm cow={query.data} />;
}

function CowForm({ cow }: { cow?: CowDetail }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const lists = useLists();
  const isEdit = !!cow;

  const [pendingPhotos, setPendingPhotos] = useState<File[]>([]);
  const [mother, setMother] = useState<ParentRef | null>(cow?.mother ?? null);
  const [father, setFather] = useState<ParentRef | null>(cow?.father ?? null);

  const form = useForm<CowFormValues>({
    resolver: zodResolver(cowFormSchema),
    defaultValues: cow ? cowToForm(cow) : emptyCowForm,
    mode: 'onTouched',
  });
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = form;

  const category = watch('category');
  const origin = watch('origin');
  const dateOfBirth = watch('dateOfBirth');
  const breed = watch('breed');
  const forcedSex = defaultSexForCategory(category);

  const breedOptions = (() => {
    const base = lists.data?.cowBreeds ?? [];
    return breed && !base.includes(breed) ? [breed, ...base] : base;
  })();

  const save = useMutation({
    mutationFn: async (values: CowFormValues) => {
      const saved = cow
        ? await api.put<CowDetail>(`/cows/${cow.id}`, values)
        : await api.post<CowDetail>('/cows', values);
      let photoFailed = false;
      if (!cow && pendingPhotos.length) {
        try {
          const fd = new FormData();
          pendingPhotos.forEach((f) => fd.append('photos', f));
          await api.upload(`/cows/${saved.id}/photos`, fd);
        } catch {
          photoFailed = true;
        }
      }
      return { saved, photoFailed };
    },
    onSuccess: ({ saved, photoFailed }) => {
      qc.setQueryData(keys.cow(saved.id), saved);
      void qc.invalidateQueries({ queryKey: keys.cows });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      void qc.invalidateQueries({ queryKey: keys.lists });
      if (photoFailed) toast.warning(sq.cows.form.toasts.photosFailed);
      else toast.success(cow ? sq.cows.form.toasts.saved : sq.cows.form.toasts.created);
      navigate(`/lopet/${saved.id}`);
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
      else toast.error(errorMessage(err, sq.cows.form.toasts.checkMarked));
      scrollToFirstError();
    },
  });

  function scrollToFirstError() {
    setTimeout(() => {
      document.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 50);
  }

  const dobValid = dateOfBirth && isValidIsoDate(dateOfBirth);

  return (
    <FormProvider {...form}>
      <PageHeader
        title={cow ? sq.cows.form.titleEdit : sq.cows.form.titleNew}
        description={cow ? `${cow.name ? `${cow.name} · ` : ''}${cow.earTag}` : sq.cows.form.descriptionNew}
        back={cow ? { to: `/lopet/${cow.id}`, label: sq.cows.form.backToProfile } : { to: '/lopet', label: sq.cows.form.backToList }}
      />

      <form
        noValidate
        onSubmit={handleSubmit(
          (values) => save.mutate(values),
          () => {
            toast.error(sq.cows.form.toasts.fixFields);
            scrollToFirstError();
          },
        )}
        className="space-y-5 pb-4"
      >
        <FormSection title={sq.cows.form.sections.basics}>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label={sq.cows.form.fields.earTag.label}
              htmlFor="earTag"
              required
              error={errors.earTag?.message}
              hint={cow?.earTagIsTemporary ? sq.cows.form.fields.earTag.temporaryHint : undefined}
            >
              <Input
                id="earTag"
                autoCapitalize="characters"
                autoComplete="off"
                placeholder={sq.cows.form.fields.earTag.placeholder}
                aria-invalid={!!errors.earTag}
                {...register('earTag')}
              />
            </FormField>
            <FormField label={sq.cows.form.fields.name.label} htmlFor="name" error={errors.name?.message}>
              <Input id="name" autoComplete="off" placeholder={sq.cows.form.fields.name.placeholder} {...register('name')} />
            </FormField>
          </div>

          <FormField label={sq.cows.form.fields.category} required error={errors.category?.message}>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <SegmentedChoice
                  aria-label={sq.cows.form.fields.category}
                  columns="grid-cols-2 sm:grid-cols-4"
                  value={field.value}
                  onChange={(v) => {
                    field.onChange(v);
                    const forced = defaultSexForCategory(v);
                    if (forced) setValue('sex', forced, { shouldValidate: true });
                  }}
                  options={toOptions(CATEGORY_LABELS)}
                />
              )}
            />
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label={sq.cows.form.fields.sex.label}
              required
              error={errors.sex?.message}
              hint={forcedSex ? sq.cows.form.fields.sex.hintAuto : sq.cows.form.fields.sex.hintCalf}
            >
              <Controller
                control={control}
                name="sex"
                render={({ field }) => (
                  <SegmentedChoice
                    aria-label={sq.cows.form.fields.sex.label}
                    value={field.value}
                    onChange={field.onChange}
                    disabled={!!forcedSex}
                    options={toOptions(SEX_LABELS)}
                  />
                )}
              />
            </FormField>

            <FormField label={sq.cows.form.fields.purpose} required error={errors.purpose?.message}>
              <Controller
                control={control}
                name="purpose"
                render={({ field }) => (
                  <SegmentedChoice
                    aria-label={sq.cows.form.fields.purpose}
                    columns="grid-cols-3"
                    value={field.value}
                    onChange={field.onChange}
                    options={toOptions(COW_PURPOSE_LABELS)}
                  />
                )}
              />
            </FormField>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label={sq.cows.form.fields.breed} htmlFor="breed" error={errors.breed?.message}>
              <Controller
                control={control}
                name="breed"
                render={({ field }) => (
                  <Select value={field.value || NONE} onValueChange={(v) => field.onChange(v === NONE ? '' : v)}>
                    <SelectTrigger id="breed" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>{sq.cows.form.fields.none}</SelectItem>
                      {breedOptions.map((b) => (
                        <SelectItem key={b} value={b}>
                          {b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              label={sq.cows.form.fields.dateOfBirth.label}
              htmlFor="dateOfBirth"
              error={errors.dateOfBirth?.message}
              hint={dobValid ? sq.cows.form.fields.dateOfBirth.hintAge(formatAge(dateOfBirth)) : sq.cows.form.fields.dateOfBirth.hintAuto}
            >
              <Controller
                control={control}
                name="dateOfBirth"
                render={({ field }) => (
                  <DateInput
                    id="dateOfBirth"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={!!errors.dateOfBirth}
                    max={todayIso()}
                  />
                )}
              />
            </FormField>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label={sq.cows.form.fields.color.label} htmlFor="colorMarkings" error={errors.colorMarkings?.message}>
              <Input
                id="colorMarkings"
                placeholder={sq.cows.form.fields.color.placeholder}
                {...register('colorMarkings')}
              />
            </FormField>
            <FormField
              label={sq.cows.form.fields.location.label}
              htmlFor="locationId"
              error={errors.locationId?.message}
              hint={
                (lists.data?.locations.length ?? 0) === 0 ? (
                  <>
                    {sq.cows.form.fields.location.addHintBefore}
                    <Link to="/cilesimet" className="font-semibold text-forest-700 underline">
                      {sq.cows.form.fields.location.addHintLink}
                    </Link>
                    {sq.cows.form.fields.location.addHintAfter}
                  </>
                ) : undefined
              }
            >
              <Controller
                control={control}
                name="locationId"
                render={({ field }) => (
                  <Select
                    value={field.value ? String(field.value) : NONE}
                    onValueChange={(v) => field.onChange(v === NONE ? null : Number(v))}
                  >
                    <SelectTrigger id="locationId" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>{sq.cows.form.fields.none}</SelectItem>
                      {(lists.data?.locations ?? []).map((l) => (
                        <SelectItem key={l.id} value={String(l.id)}>
                          {l.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection title={sq.cows.form.sections.origin}>
          <FormField label={sq.cows.form.fields.origin.label} error={errors.origin?.message}>
            <Controller
              control={control}
              name="origin"
              render={({ field }) => (
                <SegmentedChoice
                  aria-label={sq.cows.form.fields.origin.aria}
                  value={field.value}
                  onChange={field.onChange}
                  options={toOptions(ORIGIN_LABELS)}
                />
              )}
            />
          </FormField>
          {origin === 'BOUGHT' && (
            <div className="grid gap-5 sm:grid-cols-3">
              <FormField label={sq.cows.form.fields.purchaseDate} htmlFor="purchaseDate" error={errors.purchaseDate?.message}>
                <Controller
                  control={control}
                  name="purchaseDate"
                  render={({ field }) => (
                    <DateInput
                      id="purchaseDate"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={!!errors.purchaseDate}
                      max={todayIso()}
                    />
                  )}
                />
              </FormField>
              <FormField label={sq.cows.form.fields.seller.label} htmlFor="seller" error={errors.seller?.message}>
                <Input id="seller" placeholder={sq.cows.form.fields.seller.placeholder} {...register('seller')} />
              </FormField>
              <FormField label={sq.cows.form.fields.purchasePrice} htmlFor="purchasePrice" error={errors.purchasePrice?.message}>
                <MoneyInput id="purchasePrice" aria-invalid={!!errors.purchasePrice} {...register('purchasePrice')} />
              </FormField>
            </div>
          )}
        </FormSection>

        <FormSection
          title={sq.cows.form.sections.parents}
          description={sq.cows.form.sections.parentsDescription}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <ParentField
              label={sq.cows.form.fields.mother}
              sex="FEMALE"
              excludeId={cow?.id}
              selected={mother}
              tag={watch('motherEarTag')}
              error={errors.motherId?.message ?? errors.motherEarTag?.message}
              onSelect={(p) => {
                setMother(p);
                setValue('motherId', p?.id ?? null, { shouldDirty: true });
              }}
              onTagChange={(t) => setValue('motherEarTag', t, { shouldDirty: true })}
            />
            <ParentField
              label={sq.cows.form.fields.father}
              sex="MALE"
              excludeId={cow?.id}
              selected={father}
              tag={watch('fatherEarTag')}
              error={errors.fatherId?.message ?? errors.fatherEarTag?.message}
              onSelect={(p) => {
                setFather(p);
                setValue('fatherId', p?.id ?? null, { shouldDirty: true });
              }}
              onTagChange={(t) => setValue('fatherEarTag', t, { shouldDirty: true })}
            />
          </div>
        </FormSection>

        <FormSection title={sq.cows.form.sections.official}>
          <FormField
            label={sq.cows.form.fields.registration.label}
            htmlFor="registrationNumber"
            error={errors.registrationNumber?.message}
            hint={sq.cows.form.fields.registration.hint}
          >
            <Input id="registrationNumber" autoComplete="off" {...register('registrationNumber')} />
          </FormField>
        </FormSection>

        <FormSection title={sq.cows.form.sections.photos} description={sq.cows.form.sections.photosDescription}>
          {cow ? (
            <CowPhotoManager cow={cow} />
          ) : (
            <PhotoPicker files={pendingPhotos} onChange={setPendingPhotos} />
          )}
        </FormSection>

        <FormSection title={sq.cows.form.sections.notes}>
          <FormField label={sq.cows.form.fields.notes.label} htmlFor="notes" error={errors.notes?.message}>
            <Textarea id="notes" rows={4} placeholder={sq.cows.form.fields.notes.placeholder} {...register('notes')} />
          </FormField>
        </FormSection>

        <FormSection title={sq.cows.form.sections.status}>
          <StatusFields />
        </FormSection>

        {/* Sticky action bar: stays above the bottom navigation on phones */}
        <div className="sticky bottom-20 z-20 flex gap-3 rounded-3xl border bg-card/95 p-3 shadow-lift backdrop-blur lg:bottom-4">
          <Button type="button" variant="outline" size="lg" asChild className="flex-1 sm:flex-none">
            <Link to={cow ? `/lopet/${cow.id}` : '/lopet'}>{sq.cows.form.actions.cancel}</Link>
          </Button>
          <Button type="submit" size="lg" className="flex-[2] sm:ml-auto sm:flex-none sm:px-10" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {save.isPending ? sq.cows.form.actions.saving : isEdit ? sq.cows.form.actions.saveChanges : sq.cows.form.actions.save}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
