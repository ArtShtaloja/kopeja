import { useState } from 'react';
import { Controller, useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Syringe, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  SPECIES_LABELS,
  sq,
  toOptions,
  vaccineTemplateSchema,
  type Species,
  type VaccineTemplateDTO,
  type VaccineTemplateValues,
} from '@kopeja/shared';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorState } from '@/components/shared/ErrorState';
import { FormField } from '@/components/shared/FormField';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { keys, useVaccineTemplates } from '@/lib/queries';
import { SettingsCard } from './SettingsCard';

const T = sq.documents.templates;
const INTERVAL_CHIPS = [30, 60, 90, 180, 365] as const;

function useRefreshTemplates() {
  const qc = useQueryClient();
  return () => void qc.invalidateQueries({ queryKey: keys.vaccineTemplates });
}

/** Number of days between doses: quick chips plus a free number field. Empty means "no repeat". */
function IntervalField({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: number | null;
  onChange: (v: number | null) => void;
  invalid?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        placeholder={T.intervalPlaceholder}
        aria-invalid={invalid || undefined}
        value={value === null ? '' : String(value)}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
          onChange(digits === '' ? null : Number(digits));
        }}
      />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={T.intervalLabel}>
        {INTERVAL_CHIPS.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={value === d}
            onClick={() => onChange(d)}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
              value === d
                ? 'border-forest-600 bg-forest-50 text-forest-800'
                : 'border-input bg-card text-foreground/75 hover:border-forest-300'
            }`}
          >
            {T.intervalChip(d)}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={value === null}
          onClick={() => onChange(null)}
          className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
            value === null
              ? 'border-forest-600 bg-forest-50 text-forest-800'
              : 'border-input bg-card text-foreground/75 hover:border-forest-300'
          }`}
        >
          {T.intervalNone}
        </button>
      </div>
    </div>
  );
}

function TemplateFields({
  form,
  idPrefix,
  species,
  showSpecies,
}: {
  form: UseFormReturn<VaccineTemplateValues>;
  idPrefix: string;
  species: Species;
  showSpecies?: boolean;
}) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  return (
    <div className="space-y-5">
      <FormField label={T.nameLabel} htmlFor={`${idPrefix}-name`} required error={errors.name?.message}>
        <Input
          id={`${idPrefix}-name`}
          autoComplete="off"
          placeholder={species === 'COW' ? T.namePlaceholderCow : T.namePlaceholderChicken}
          aria-invalid={!!errors.name}
          {...register('name')}
        />
      </FormField>

      {showSpecies && (
        <FormField label={T.speciesLabel} error={errors.species?.message}>
          <Controller
            control={control}
            name="species"
            render={({ field }) => (
              <SegmentedChoice
                aria-label={T.speciesLabel}
                value={field.value}
                onChange={field.onChange}
                options={toOptions(SPECIES_LABELS)}
              />
            )}
          />
        </FormField>
      )}

      <FormField
        label={T.intervalLabel}
        htmlFor={`${idPrefix}-interval`}
        hint={T.intervalHint}
        error={errors.repeatIntervalDays?.message}
      >
        <Controller
          control={control}
          name="repeatIntervalDays"
          render={({ field }) => (
            <IntervalField
              id={`${idPrefix}-interval`}
              value={field.value}
              onChange={field.onChange}
              invalid={!!errors.repeatIntervalDays}
            />
          )}
        />
      </FormField>

      <FormField label={T.notesLabel} htmlFor={`${idPrefix}-notes`} error={errors.notes?.message}>
        <Input
          id={`${idPrefix}-notes`}
          autoComplete="off"
          placeholder={T.notesPlaceholder}
          aria-invalid={!!errors.notes}
          {...register('notes')}
        />
      </FormField>
    </div>
  );
}

function AddTemplateForm({ species }: { species: Species }) {
  const refresh = useRefreshTemplates();
  const form = useForm<VaccineTemplateValues>({
    resolver: zodResolver(vaccineTemplateSchema),
    defaultValues: { name: '', species, repeatIntervalDays: null, notes: '' },
  });
  const { handleSubmit, setError, reset } = form;

  const add = useMutation({
    mutationFn: (v: VaccineTemplateValues) =>
      api.post<VaccineTemplateDTO>('/settings/vaccine-templates', { ...v, species }),
    onSuccess: (t) => {
      reset({ name: '', species, repeatIntervalDays: null, notes: '' });
      refresh();
      toast.success(T.added(t.name));
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <form
      onSubmit={handleSubmit((v) => add.mutate(v))}
      noValidate
      className="space-y-4 rounded-2xl border bg-cream-100/50 p-4"
    >
      <h3 className="font-sans text-sm font-semibold text-forest-900">{T.addTitle}</h3>
      <TemplateFields form={form} idPrefix={`vt-add-${species}`} species={species} />
      <Button type="submit" size="lg" disabled={add.isPending} className="w-full sm:w-auto">
        {add.isPending ? <Loader2 className="animate-spin" /> : <Plus />} {T.add}
      </Button>
    </form>
  );
}

function EditTemplateDialog({ template, onClose }: { template: VaccineTemplateDTO | null; onClose: () => void }) {
  const refresh = useRefreshTemplates();
  const form = useForm<VaccineTemplateValues>({
    resolver: zodResolver(vaccineTemplateSchema),
    values: {
      name: template?.name ?? '',
      species: template?.species ?? 'COW',
      repeatIntervalDays: template?.repeatIntervalDays ?? null,
      notes: template?.notes ?? '',
    },
  });
  const { handleSubmit, setError, watch } = form;

  const save = useMutation({
    mutationFn: (v: VaccineTemplateValues) => api.put<VaccineTemplateDTO>(`/settings/vaccine-templates/${template!.id}`, v),
    onSuccess: () => {
      refresh();
      toast.success(T.saved);
      onClose();
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <Dialog open={!!template} onOpenChange={(o) => !o && !save.isPending && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{T.editTitle}</DialogTitle>
          <DialogDescription>{T.editDescription}</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-5">
          <TemplateFields form={form} idPrefix="vt-edit" species={watch('species')} showSpecies />
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
              {T.cancel}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" />}
              {T.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TemplateSection({ species }: { species: Species }) {
  const refresh = useRefreshTemplates();
  const list = useVaccineTemplates();
  const [editing, setEditing] = useState<VaccineTemplateDTO | null>(null);
  const [deleting, setDeleting] = useState<VaccineTemplateDTO | null>(null);

  const remove = useMutation({
    mutationFn: (t: VaccineTemplateDTO) => api.delete(`/settings/vaccine-templates/${t.id}`),
    onSuccess: () => {
      refresh();
      toast.success(T.removed);
      setDeleting(null);
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  const mine = (list.data ?? []).filter((t) => t.species === species);

  return (
    <div className="space-y-5">
      <AddTemplateForm species={species} />

      <div>
        <h3 className="mb-2 font-sans text-sm font-semibold text-forest-900">{T.listTitle}</h3>
        {list.isPending ? (
          <div className="space-y-2" aria-busy="true" aria-label="Duke ngarkuar">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-2xl" />
            ))}
          </div>
        ) : list.isError ? (
          <ErrorState message={T.loadError} onRetry={() => void list.refetch()} />
        ) : mine.length === 0 ? (
          <p className="rounded-2xl border border-dashed bg-cream-100/60 p-5 text-center text-sm text-muted-foreground">
            {species === 'COW' ? T.emptyCow : T.emptyChicken}
          </p>
        ) : (
          <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border">
            {mine.map((t) => (
              <li key={t.id} className="flex items-center gap-2 py-2 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-forest-900">{t.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.repeatIntervalDays ? T.repeatsEvery(t.repeatIntervalDays) : T.noRepeat}
                  </p>
                  {t.notes && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{t.notes}</p>}
                </div>
                <Button variant="ghost" size="icon" aria-label={T.editLabel(t.name)} onClick={() => setEditing(t)}>
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive"
                  aria-label={T.removeLabel(t.name)}
                  onClick={() => setDeleting(t)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <EditTemplateDialog template={editing} onClose={() => setEditing(null)} />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={deleting ? T.removeTitle(deleting.name) : ''}
        description={T.removeText}
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </div>
  );
}

const TRIGGER =
  'h-11 flex-1 rounded-xl px-4 text-sm font-semibold data-active:bg-card data-active:text-forest-800 data-active:shadow-soft';

export function VaccineTemplatesCard() {
  return (
    <SettingsCard icon={Syringe} title={T.title} description={T.description}>
      <Tabs defaultValue="COW" className="gap-5">
        <TabsList
          className="group-data-horizontal/tabs:h-auto w-full rounded-2xl bg-secondary/70 p-1 sm:max-w-xs"
          aria-label={T.tabsLabel}
        >
          <TabsTrigger value="COW" className={TRIGGER}>
            {T.tabCow}
          </TabsTrigger>
          <TabsTrigger value="CHICKEN" className={TRIGGER}>
            {T.tabChicken}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="COW">
          <TemplateSection species="COW" />
        </TabsContent>
        <TabsContent value="CHICKEN">
          <TemplateSection species="CHICKEN" />
        </TabsContent>
      </Tabs>
    </SettingsCard>
  );
}
