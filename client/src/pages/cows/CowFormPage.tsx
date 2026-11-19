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
  usePageTitle(isEdit ? 'Ndrysho lopën' : 'Shto lopë');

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
        message={notFound ? 'Kjo lopë nuk u gjet.' : 'Lopa nuk u ngarkua.'}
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
      if (photoFailed) toast.warning('Lopa u ruajt, por fotot nuk u ngarkuan. Provoni t’i shtoni përsëri.');
      else toast.success(cow ? 'Ndryshimet u ruajtën.' : 'Lopa u shtua me sukses.');
      navigate(`/lopet/${saved.id}`);
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
      else toast.error(errorMessage(err, 'Kontrolloni fushat e shënuara.'));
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
        title={cow ? 'Ndrysho lopën' : 'Shto lopë'}
        description={cow ? `${cow.name ? `${cow.name} · ` : ''}${cow.earTag}` : 'Plotësoni të dhënat e lopës. Vetëm numri i vathës është i detyrueshëm.'}
        back={cow ? { to: `/lopet/${cow.id}`, label: 'Kthehu te profili' } : { to: '/lopet', label: 'Të gjitha lopët' }}
      />

      <form
        noValidate
        onSubmit={handleSubmit(
          (values) => save.mutate(values),
          () => {
            toast.error('Disa fusha duhen korrigjuar.');
            scrollToFirstError();
          },
        )}
        className="space-y-5 pb-4"
      >
        <FormSection title="Të dhënat bazë">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Numri i vathës"
              htmlFor="earTag"
              required
              error={errors.earTag?.message}
              hint={cow?.earTagIsTemporary ? 'Vathë e përkohshme. Shkruani vathën e vërtetë kur ta merrni.' : undefined}
            >
              <Input
                id="earTag"
                autoCapitalize="characters"
                autoComplete="off"
                placeholder="P.sh. XK-10420031"
                aria-invalid={!!errors.earTag}
                {...register('earTag')}
              />
            </FormField>
            <FormField label="Emri" htmlFor="name" error={errors.name?.message}>
              <Input id="name" autoComplete="off" placeholder="P.sh. Bardha" {...register('name')} />
            </FormField>
          </div>

          <FormField label="Kategoria" required error={errors.category?.message}>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <SegmentedChoice
                  aria-label="Kategoria"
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
              label="Gjinia"
              required
              error={errors.sex?.message}
              hint={forcedSex ? 'Caktohet automatikisht nga kategoria.' : 'Zgjidhni gjininë e viçit.'}
            >
              <Controller
                control={control}
                name="sex"
                render={({ field }) => (
                  <SegmentedChoice
                    aria-label="Gjinia"
                    value={field.value}
                    onChange={field.onChange}
                    disabled={!!forcedSex}
                    options={toOptions(SEX_LABELS)}
                  />
                )}
              />
            </FormField>

            <FormField label="Qëllimi" required error={errors.purpose?.message}>
              <Controller
                control={control}
                name="purpose"
                render={({ field }) => (
                  <SegmentedChoice
                    aria-label="Qëllimi"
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
            <FormField label="Raca" htmlFor="breed" error={errors.breed?.message}>
              <Controller
                control={control}
                name="breed"
                render={({ field }) => (
                  <Select value={field.value || NONE} onValueChange={(v) => field.onChange(v === NONE ? '' : v)}>
                    <SelectTrigger id="breed" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>— Pa zgjedhur —</SelectItem>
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
              label="Data e lindjes"
              htmlFor="dateOfBirth"
              error={errors.dateOfBirth?.message}
              hint={dobValid ? `Mosha: ${formatAge(dateOfBirth)}` : 'Mosha llogaritet automatikisht.'}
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
            <FormField label="Ngjyra dhe shenjat" htmlFor="colorMarkings" error={errors.colorMarkings?.message}>
              <Input
                id="colorMarkings"
                placeholder="P.sh. e bardhë me njolla të zeza"
                {...register('colorMarkings')}
              />
            </FormField>
            <FormField
              label="Stalla / vendndodhja"
              htmlFor="locationId"
              error={errors.locationId?.message}
              hint={
                (lists.data?.locations.length ?? 0) === 0 ? (
                  <>
                    Shtoni stalla te <Link to="/cilesimet" className="font-semibold text-forest-700 underline">Cilësimet</Link>.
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
                      <SelectItem value={NONE}>— Pa zgjedhur —</SelectItem>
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

        <FormSection title="Origjina">
          <FormField label="Si erdhi në fermë?" error={errors.origin?.message}>
            <Controller
              control={control}
              name="origin"
              render={({ field }) => (
                <SegmentedChoice
                  aria-label="Origjina"
                  value={field.value}
                  onChange={field.onChange}
                  options={toOptions(ORIGIN_LABELS)}
                />
              )}
            />
          </FormField>
          {origin === 'BOUGHT' && (
            <div className="grid gap-5 sm:grid-cols-3">
              <FormField label="Data e blerjes" htmlFor="purchaseDate" error={errors.purchaseDate?.message}>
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
              <FormField label="Shitësi" htmlFor="seller" error={errors.seller?.message}>
                <Input id="seller" placeholder="Emri i shitësit" {...register('seller')} />
              </FormField>
              <FormField label="Çmimi i blerjes" htmlFor="purchasePrice" error={errors.purchasePrice?.message}>
                <MoneyInput id="purchasePrice" aria-invalid={!!errors.purchasePrice} {...register('purchasePrice')} />
              </FormField>
            </div>
          )}
        </FormSection>

        <FormSection
          title="Prindërit"
          description="Zgjidhni nga kafshët e fermës, ose shkruani numrin e vathës nëse prindi nuk është në fermë."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <ParentField
              label="Nëna"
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
              label="Babai"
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

        <FormSection title="Regjistrimi zyrtar">
          <FormField
            label="Numri i regjistrimit / pasaportës"
            htmlFor="registrationNumber"
            error={errors.registrationNumber?.message}
            hint="Opsional."
          >
            <Input id="registrationNumber" autoComplete="off" {...register('registrationNumber')} />
          </FormField>
        </FormSection>

        <FormSection title="Foto" description="Foto e parë është foto kryesore. Mund të bëni foto direkt me telefon.">
          {cow ? (
            <CowPhotoManager cow={cow} />
          ) : (
            <PhotoPicker files={pendingPhotos} onChange={setPendingPhotos} />
          )}
        </FormSection>

        <FormSection title="Shënime">
          <FormField label="Shënime" htmlFor="notes" error={errors.notes?.message}>
            <Textarea id="notes" rows={4} placeholder="Çdo gjë tjetër që dëshironi të mbani mend…" {...register('notes')} />
          </FormField>
        </FormSection>

        <FormSection title="Statusi">
          <StatusFields />
        </FormSection>

        {/* Sticky action bar: stays above the bottom navigation on phones */}
        <div className="sticky bottom-20 z-20 flex gap-3 rounded-3xl border bg-card/95 p-3 shadow-lift backdrop-blur lg:bottom-4">
          <Button type="button" variant="outline" size="lg" asChild className="flex-1 sm:flex-none">
            <Link to={cow ? `/lopet/${cow.id}` : '/lopet'}>Anulo</Link>
          </Button>
          <Button type="submit" size="lg" className="flex-[2] sm:ml-auto sm:flex-none sm:px-10" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {save.isPending ? 'Duke ruajtur…' : isEdit ? 'Ruaj ndryshimet' : 'Ruaj'}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
