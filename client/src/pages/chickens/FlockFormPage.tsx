import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  FLOCK_PURPOSES,
  FLOCK_PURPOSE_LABELS,
  flockFormSchema,
  sq,
  todayIso,
  type FlockDTO,
  type FlockFormValues,
} from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { ErrorState } from '@/components/shared/ErrorState';
import { FormField } from '@/components/shared/FormField';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { flockPhotoUrl, keys, useLists } from '@/lib/queries';
import { CountInput } from './CountInput';
import { FlockPhotoField } from './FlockPhotoField';

const NONE = '__none';

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
      <h2 className="font-heading text-lg font-semibold text-forest-900">{title}</h2>
      {description && <p className="mt-0.5 mb-4 text-sm text-muted-foreground">{description}</p>}
      {!description && <div className="mb-4" />}
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function toFormValues(flock?: FlockDTO): FlockFormValues {
  if (!flock) {
    return {
      name: '',
      breed: '',
      purpose: 'EGGS',
      acquiredDate: todayIso(),
      startingCount: Number.NaN,
      currentCount: 0,
      locationId: null,
      notes: '',
    };
  }
  return {
    name: flock.name,
    breed: flock.breed ?? '',
    purpose: flock.purpose,
    acquiredDate: flock.acquiredDate ?? '',
    startingCount: flock.startingCount,
    currentCount: flock.currentCount,
    locationId: flock.locationId,
    notes: flock.notes ?? '',
  };
}

function FlockForm({ flock }: { flock?: FlockDTO }) {
  const isEdit = !!flock;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const lists = useLists();

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);

  const form = useForm<FlockFormValues>({
    resolver: zodResolver(flockFormSchema),
    defaultValues: toFormValues(flock),
  });
  const { control, register, handleSubmit, setError, formState } = form;
  const { errors } = formState;

  const save = useMutation({
    mutationFn: async (values: FlockFormValues) => {
      // A new flock always starts with every bird alive; the server enforces this too.
      const body = { ...values, currentCount: isEdit ? values.currentCount : values.startingCount };
      const saved = flock
        ? await api.put<FlockDTO>(`/flocks/${flock.id}`, body)
        : await api.post<FlockDTO>('/flocks', body);

      let photoFailed = false;
      try {
        if (photoFile) {
          const fd = new FormData();
          fd.append('photo', photoFile);
          await api.upload(`/flocks/${saved.id}/photo`, fd);
        } else if (photoRemoved && flock?.hasPhoto) {
          await api.delete(`/flocks/${saved.id}/photo`);
        }
      } catch {
        photoFailed = true;
      }
      return { saved, photoFailed };
    },
    onSuccess: ({ saved, photoFailed }) => {
      void qc.invalidateQueries({ queryKey: keys.flocks });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      void qc.invalidateQueries({ queryKey: keys.lists });
      if (photoFailed) {
        toast.warning(sq.flocks.form.toasts.photoFailed);
      } else {
        toast.success(isEdit ? sq.flocks.form.toasts.saved : sq.flocks.form.toasts.created);
      }
      navigate(`/pulat/${saved.id}`, { replace: true });
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  const breeds = lists.data?.chickenBreeds ?? [];
  const locations = lists.data?.locations ?? [];
  const busy = save.isPending;

  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate className="max-w-2xl space-y-5">
      <Section title={sq.flocks.form.sections.data}>
        <FormField label={sq.flocks.form.fields.name.label} htmlFor="name" required error={errors.name?.message}>
          <Input id="name" placeholder={sq.flocks.form.fields.name.placeholder} autoComplete="off" aria-invalid={!!errors.name} {...register('name')} />
        </FormField>

        <FormField label={sq.flocks.form.fields.breed.label} htmlFor="breed" error={errors.breed?.message}>
          <Controller
            control={control}
            name="breed"
            render={({ field }) => (
              <Select value={field.value || NONE} onValueChange={(v) => field.onChange(v === NONE ? '' : v)}>
                <SelectTrigger id="breed" className="w-full">
                  <SelectValue placeholder={sq.flocks.form.fields.breed.placeholder} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{sq.flocks.form.fields.none}</SelectItem>
                  {breeds.map((b) => (
                    <SelectItem key={b} value={b}>
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField label={sq.flocks.form.fields.purpose} error={errors.purpose?.message}>
          <Controller
            control={control}
            name="purpose"
            render={({ field }) => (
              <div role="radiogroup" aria-label={sq.flocks.form.fields.purpose} className="grid grid-cols-3 gap-2">
                {FLOCK_PURPOSES.map((p) => {
                  const checked = field.value === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      onClick={() => field.onChange(p)}
                      className={`min-h-12 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none ${
                        checked
                          ? 'border-forest-700 bg-forest-700 text-cream-100 shadow-soft'
                          : 'border-input bg-card text-forest-900 hover:bg-forest-50'
                      }`}
                    >
                      {FLOCK_PURPOSE_LABELS[p]}
                    </button>
                  );
                })}
              </div>
            )}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={sq.flocks.form.fields.acquiredDate} htmlFor="acquiredDate" error={errors.acquiredDate?.message}>
            <Controller
              control={control}
              name="acquiredDate"
              render={({ field }) => (
                <DateInput
                  id="acquiredDate"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  max={todayIso()}
                  invalid={!!errors.acquiredDate}
                />
              )}
            />
          </FormField>

          <FormField label={sq.flocks.form.fields.location.label} htmlFor="locationId" error={errors.locationId?.message}
            hint={locations.length === 0 ? (
              <>
                {sq.flocks.form.fields.location.noneHint}
                <Link to="/cilesimet" className="font-semibold text-forest-700 underline">
                  {sq.flocks.form.fields.location.addLink}
                </Link>
                .
              </>
            ) : undefined}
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
                    <SelectValue placeholder={sq.flocks.form.fields.location.placeholder} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>{sq.flocks.form.fields.none}</SelectItem>
                    {locations.map((l) => (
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
      </Section>

      <Section
        title={sq.flocks.form.sections.count}
        description={isEdit ? undefined : sq.flocks.form.sections.countDescription}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={sq.flocks.form.fields.startingCount.label} htmlFor="startingCount" required error={errors.startingCount?.message}>
            <Controller
              control={control}
              name="startingCount"
              render={({ field }) => (
                <CountInput
                  id="startingCount"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={!!errors.startingCount}
                  placeholder={sq.flocks.form.fields.startingCount.placeholder}
                />
              )}
            />
          </FormField>

          {isEdit && (
            <FormField
              label={sq.flocks.form.fields.currentCount.label}
              htmlFor="currentCount"
              required
              error={errors.currentCount?.message}
              hint={sq.flocks.form.fields.currentCount.hint}
            >
              <Controller
                control={control}
                name="currentCount"
                render={({ field }) => (
                  <CountInput
                    id="currentCount"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={!!errors.currentCount}
                  />
                )}
              />
            </FormField>
          )}
        </div>
      </Section>

      <Section title={sq.flocks.form.sections.photo}>
        <FlockPhotoField
          currentUrl={flock?.hasPhoto ? `${flockPhotoUrl(flock.id)}?v=${encodeURIComponent(flock.updatedAt)}` : null}
          file={photoFile}
          removed={photoRemoved}
          onFileChange={setPhotoFile}
          onRemovedChange={setPhotoRemoved}
        />
      </Section>

      <Section title={sq.flocks.form.sections.notes}>
        <FormField label={sq.flocks.form.fields.notes.label} htmlFor="notes" error={errors.notes?.message}>
          <Textarea id="notes" rows={4} placeholder={sq.flocks.form.fields.notes.placeholder} {...register('notes')} />
        </FormField>
      </Section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" size="lg" disabled={busy} onClick={() => navigate(isEdit ? `/pulat/${flock!.id}` : '/pulat')}>
          {sq.flocks.form.actions.cancel}
        </Button>
        <Button type="submit" size="lg" disabled={busy} className="sm:min-w-40">
          {busy && <Loader2 className="animate-spin" />}
          {sq.flocks.form.actions.save}
        </Button>
      </div>
    </form>
  );
}

function FormSkeleton() {
  return (
    <div className="max-w-2xl space-y-5" aria-busy="true" aria-label={sq.flocks.form.loading}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-4 rounded-3xl border bg-card p-6 shadow-soft">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}

export default function FlockFormPage() {
  const params = useParams();
  const id = params.id ? Number(params.id) : null;
  const isEdit = id !== null;
  usePageTitle(isEdit ? sq.flocks.form.titleEdit : sq.flocks.form.pageTitleNew);

  // Only load the flock when editing (the shared useFlock hook has no `enabled` switch).
  const flockQuery = useQuery({
    queryKey: keys.flock(id ?? 0),
    queryFn: () => api.get<FlockDTO>(`/flocks/${id}`),
    enabled: isEdit,
  });
  const title = isEdit ? sq.flocks.form.titleEdit : sq.flocks.form.titleNew;
  const back = isEdit ? { to: `/pulat/${id}`, label: sq.flocks.form.backToFlock } : { to: '/pulat', label: sq.flocks.form.backToList };

  if (isEdit && (id === null || Number.isNaN(id))) {
    return <ErrorState message={sq.flocks.form.notFound} />;
  }

  return (
    <>
      <PageHeader title={title} back={back} />
      {isEdit ? (
        flockQuery.isPending ? (
          <FormSkeleton />
        ) : flockQuery.isError ? (
          <ErrorState
            message={
              flockQuery.error instanceof ApiError && flockQuery.error.status === 404
                ? sq.flocks.form.notFound
                : sq.flocks.form.loadError
            }
            onRetry={() => void flockQuery.refetch()}
          />
        ) : (
          <FlockForm key={flockQuery.data.id} flock={flockQuery.data} />
        )
      ) : (
        <FlockForm />
      )}
    </>
  );
}
