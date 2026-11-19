import { useRef, useState } from 'react';
import { Controller, FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Syringe } from 'lucide-react';
import { toast } from 'sonner';
import {
  CATEGORY_LABELS,
  bulkVaccinationSchema,
  sq,
  todayIso,
  toOptions,
  type BulkMode,
  type BulkPreviewDTO,
  type BulkVaccinationResult,
  type BulkVaccinationValues,
} from '@kopeja/shared';
import { DocumentPicker } from '@/components/documents/DocumentPicker';
import { FormField } from '@/components/shared/FormField';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDebounced } from '@/hooks/useDebounced';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { useLists } from '@/lib/queries';
import { VaccineFields } from './VaccineFields';
import { invalidateHealth } from './healthUtils';

const t = sq.health;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Ids of the selected (active) cows. Empty when opened from the Shëndeti page. */
  cowIds: number[];
  onDone?: () => void;
}

/** Record one vaccine for many cows at once (selected cows, a whole category or a whole stall). */
export function BulkVaccinationDialog({ open, onOpenChange, cowIds, onDone }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <BulkForm onOpenChange={onOpenChange} cowIds={cowIds} onDone={onDone} />
      </DialogContent>
    </Dialog>
  );
}

function BulkForm({ onOpenChange, cowIds, onDone }: Omit<Props, 'open'>) {
  const qc = useQueryClient();
  const lists = useLists();
  const [files, setFiles] = useState<File[]>([]);
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const nextDueTouched = useRef(false);

  const form = useForm<BulkVaccinationValues>({
    resolver: zodResolver(bulkVaccinationSchema),
    defaultValues: {
      mode: cowIds.length > 0 ? 'IDS' : 'CATEGORY',
      cowIds,
      category: 'COW',
      locationId: null,
      recordDate: todayIso(),
      vaccineTemplateId: null,
      vaccineName: '',
      batchNumber: '',
      nextDueDate: '',
      dose: '',
      vetName: '',
      cost: '',
      notes: '',
    },
    mode: 'onTouched',
  });
  const {
    control,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = form;
  const mode = watch('mode');
  const category = watch('category');
  const locationId = watch('locationId');

  // Live "who will get this?" count (debounced so typing/clicking does not spam the server)
  const selection = useDebounced({ mode, category, locationId }, 250);
  const selectionReady =
    (selection.mode === 'IDS' && cowIds.length > 0) ||
    (selection.mode === 'CATEGORY' && !!selection.category) ||
    (selection.mode === 'LOCATION' && !!selection.locationId);
  const preview = useQuery({
    queryKey: ['health', 'bulk-preview', selection.mode, cowIds, selection.category, selection.locationId],
    queryFn: () =>
      api.post<BulkPreviewDTO>('/health/bulk/preview', {
        mode: selection.mode,
        cowIds: selection.mode === 'IDS' ? cowIds : [],
        category: selection.mode === 'CATEGORY' ? selection.category : null,
        locationId: selection.mode === 'LOCATION' ? selection.locationId : null,
      }),
    enabled: selectionReady,
  });
  const count = selectionReady ? (preview.data?.count ?? null) : null;

  const save = useMutation({
    mutationFn: async (values: BulkVaccinationValues) => {
      const body: BulkVaccinationValues = {
        ...values,
        cowIds: values.mode === 'IDS' ? cowIds : [],
        category: values.mode === 'CATEGORY' ? values.category : null,
        locationId: values.mode === 'LOCATION' ? values.locationId : null,
      };
      const res = await api.post<BulkVaccinationResult>('/health/bulk', body);

      let filesFailed = false;
      if (files.length) {
        try {
          const fd = new FormData();
          files.forEach((f) => fd.append('files', f));
          await api.upload(`/health/bulk/${res.groupId}/documents`, fd);
        } catch {
          filesFailed = true;
        }
      }
      if (saveAsTemplate && !values.vaccineTemplateId && values.vaccineName.trim()) {
        try {
          await api.post('/settings/vaccine-templates', {
            name: values.vaccineName.trim(),
            species: 'COW',
            repeatIntervalDays: null,
            notes: '',
          });
        } catch {
          /* already saved */
        }
      }
      return { ...res, filesFailed };
    },
    onSuccess: ({ count: n, filesFailed }) => {
      void invalidateHealth(qc);
      void qc.invalidateQueries({ queryKey: ['settings'] });
      if (filesFailed) toast.warning(t.bulk.doneFilesFailed);
      else toast.success(t.bulk.done(n));
      onDone?.();
      onOpenChange(false);
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
      else toast.error(errorMessage(err, t.dialog.fixFields));
    },
  });

  const modeOptions: { value: BulkMode; label: string }[] = [
    ...(cowIds.length > 0 ? [{ value: 'IDS' as const, label: t.bulk.modeIds(cowIds.length) }] : []),
    { value: 'CATEGORY', label: t.bulk.modeCategory },
    { value: 'LOCATION', label: t.bulk.modeLocation },
  ];

  return (
    <>
      <DialogHeader className="px-6 pt-6 pb-3">
        <DialogTitle className="flex items-center gap-2 pr-8 text-lg">
          <Syringe className="size-5 text-forest-700" /> {t.bulk.title}
        </DialogTitle>
        <DialogDescription>{t.bulk.description}</DialogDescription>
      </DialogHeader>

      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={handleSubmit(
            (values) => save.mutate(values),
            () => toast.error(t.dialog.fixFields),
          )}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-3">
          <section className="space-y-3 rounded-2xl border bg-forest-50/50 p-4">
            <FormField label={t.bulk.who} error={errors.cowIds?.message}>
              <Controller
                control={control}
                name="mode"
                render={({ field }) => (
                  <SegmentedChoice
                    aria-label={t.bulk.who}
                    columns="grid-cols-1 sm:grid-cols-3"
                    value={field.value}
                    onChange={field.onChange}
                    options={modeOptions}
                  />
                )}
              />
            </FormField>

            {mode === 'CATEGORY' && (
              <FormField label={t.bulk.category} error={errors.category?.message}>
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <SegmentedChoice
                      aria-label={t.bulk.category}
                      columns="grid-cols-2 sm:grid-cols-4"
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      options={toOptions(CATEGORY_LABELS)}
                    />
                  )}
                />
              </FormField>
            )}

            {mode === 'LOCATION' && (
              <FormField
                label={t.bulk.location}
                htmlFor="bulk-location"
                error={errors.locationId?.message}
                hint={(lists.data?.locations.length ?? 0) === 0 ? t.bulk.noLocations : undefined}
              >
                <Controller
                  control={control}
                  name="locationId"
                  render={({ field }) => (
                    <Select
                      value={field.value ? String(field.value) : ''}
                      onValueChange={(v) => field.onChange(v ? Number(v) : null)}
                    >
                      <SelectTrigger id="bulk-location" className="w-full" aria-invalid={!!errors.locationId}>
                        <SelectValue placeholder={t.bulk.chooseLocation} />
                      </SelectTrigger>
                      <SelectContent>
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
            )}

            <div aria-live="polite" className="min-h-6 text-sm font-semibold">
              {!selectionReady ? null : preview.isPending ? (
                <span className="text-muted-foreground">{t.bulk.previewLoading}</span>
              ) : preview.isError ? null : preview.data.count === 0 ? (
                <span className="text-destructive">{t.bulk.previewNone}</span>
              ) : (
                <span className="text-forest-800">{t.bulk.preview(preview.data.count)}</span>
              )}
              {preview.data && preview.data.skippedInactive > 0 && (
                <span className="ml-2 font-normal text-muted-foreground">{t.bulk.skipped(preview.data.skippedInactive)}</span>
              )}
            </div>
          </section>

          <VaccineFields
            species="COW"
            nextDueTouched={nextDueTouched}
            saveAsTemplate={saveAsTemplate}
            onSaveAsTemplateChange={setSaveAsTemplate}
            costLabel={t.bulk.costPerAnimal}
            idPrefix="bulk-"
          />

          <section className="space-y-3">
            <div>
              <h3 className="font-heading text-base font-semibold text-forest-900">{t.bulk.documents}</h3>
              <p className="text-xs text-muted-foreground">{t.bulk.documentsHint}</p>
            </div>
            <DocumentPicker files={files} onChange={setFiles} disabled={save.isPending} />
          </section>
          </div>

          <DialogFooter className="gap-2 border-t px-6 py-4 sm:gap-2">
            <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)} disabled={save.isPending}>
              {t.dialog.cancel}
            </Button>
            <Button type="submit" size="lg" disabled={save.isPending || (selectionReady && count === 0)}>
              {save.isPending && <Loader2 className="animate-spin" />}
              {save.isPending ? t.dialog.saving : t.bulk.submit(count)}
            </Button>
          </DialogFooter>
        </form>
      </FormProvider>
    </>
  );
}
