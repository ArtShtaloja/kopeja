import { useRef, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FileText, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  diffDays,
  healthRecordFormSchema,
  isValidIsoDate,
  sq,
  todayIso,
  type HealthKind,
  type HealthRecordDTO,
  type HealthRecordFormValues,
} from '@kopeja/shared';
import { DocumentPicker } from '@/components/documents/DocumentPicker';
import { DocumentViewer } from '@/components/documents/DocumentViewer';
import { documentThumbUrl, isPdf } from '@/components/documents/documentUtils';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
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
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { keys } from '@/lib/queries';
import { moneyToText } from '@/pages/cows/cowFormUtils';
import { AnimalPickerField } from './AnimalPicker';
import { TreatmentFields } from './TreatmentFields';
import { VaccineFields } from './VaccineFields';
import { invalidateHealth, speciesOf, type AnimalTarget } from './healthUtils';

const t = sq.health;

export interface HealthRecordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Starting kind for a new record. */
  kind?: HealthKind;
  /** Preset animal (hides the picker). */
  animal?: AnimalTarget;
  /** Existing record to edit. */
  record?: HealthRecordDTO;
  /** Prefill for a new vaccination (e.g. from an overdue reminder). */
  prefill?: { vaccineName?: string; vaccineTemplateId?: number | null };
  onSaved?: (record: HealthRecordDTO) => void;
}

function toForm(r: HealthRecordDTO): HealthRecordFormValues {
  return {
    kind: r.kind,
    cowId: r.animal.kind === 'cow' ? r.animal.id : null,
    flockId: r.animal.kind === 'flock' ? r.animal.id : null,
    recordDate: r.recordDate,
    vaccineTemplateId: r.vaccineTemplateId,
    vaccineName: r.vaccineName ?? '',
    batchNumber: r.batchNumber ?? '',
    nextDueDate: r.nextDueDate ?? '',
    dose: r.dose ?? '',
    vetName: r.vetName ?? '',
    cost: moneyToText(r.cost),
    notes: r.notes ?? '',
    diagnosis: r.diagnosis ?? '',
    treatment: r.treatment ?? '',
    medicine: r.medicine ?? '',
    duration: r.duration ?? '',
    withdrawalMilkDays: r.withdrawalMilkDays,
    withdrawalEggsDays: r.withdrawalEggsDays,
    withdrawalMeatDays: r.withdrawalMeatDays,
  };
}

function emptyForm(kind: HealthKind, animal: AnimalTarget | undefined, prefill: HealthRecordDialogProps['prefill']): HealthRecordFormValues {
  return {
    kind,
    cowId: animal?.kind === 'cow' ? animal.id : null,
    flockId: animal?.kind === 'flock' ? animal.id : null,
    recordDate: todayIso(),
    vaccineTemplateId: prefill?.vaccineTemplateId ?? null,
    vaccineName: prefill?.vaccineName ?? '',
    batchNumber: '',
    nextDueDate: '',
    dose: '',
    vetName: '',
    cost: '',
    notes: '',
    diagnosis: '',
    treatment: '',
    medicine: '',
    duration: '',
    withdrawalMilkDays: null,
    withdrawalEggsDays: null,
    withdrawalMeatDays: null,
  };
}

const KIND_OPTIONS = (['VACCINATION', 'TREATMENT', 'VET_VISIT'] as const).map((k) => ({ value: k, label: t.kind[k] }));

export function HealthRecordDialog(props: HealthRecordDialogProps) {
  const { open, onOpenChange } = props;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        {/* The form is mounted fresh every time the dialog opens, so it always starts clean. */}
        <RecordForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function RecordForm({ onOpenChange, kind, animal, record, prefill, onSaved }: HealthRecordDialogProps) {
  const qc = useQueryClient();
  const initialTarget: AnimalTarget | null =
    animal ?? (record ? { kind: record.animal.kind, id: record.animal.id, label: record.animal.label } : null);
  const [target, setTarget] = useState<AnimalTarget | null>(initialTarget);
  const [files, setFiles] = useState<File[]>([]);
  const [existing, setExisting] = useState(record?.documents ?? []);
  const [viewer, setViewer] = useState<number | null>(null);
  const [docToDelete, setDocToDelete] = useState<number | null>(null);
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const nextDueTouched = useRef(!!record); // editing: never overwrite the stored next-due date
  const locked = !!animal || !!record;

  const form = useForm<HealthRecordFormValues>({
    resolver: zodResolver(healthRecordFormSchema),
    defaultValues: record ? toForm(record) : emptyForm(kind ?? 'VACCINATION', animal, prefill),
    mode: 'onTouched',
  });
  const {
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = form;
  const currentKind = watch('kind');
  const isCow = target?.kind !== 'flock';

  function pickTarget(next: AnimalTarget | null) {
    if (next?.kind !== target?.kind) {
      // vaccines belong to one species: a cow vaccine cannot be given to a flock
      setValue('vaccineTemplateId', null);
      setValue('vaccineName', '');
    }
    setTarget(next);
    setValue('cowId', next?.kind === 'cow' ? next.id : null, { shouldValidate: !!next });
    setValue('flockId', next?.kind === 'flock' ? next.id : null);
  }

  const save = useMutation({
    mutationFn: async (values: HealthRecordFormValues) => {
      const isVaccine = values.kind === 'VACCINATION';
      const payload: HealthRecordFormValues = isVaccine
        ? { ...values, withdrawalMilkDays: null, withdrawalEggsDays: null, withdrawalMeatDays: null }
        : values;
      const saved = record
        ? await api.put<HealthRecordDTO>(`/health/${record.id}`, payload)
        : await api.post<HealthRecordDTO>('/health', payload);

      let filesFailed = false;
      if (files.length) {
        try {
          const fd = new FormData();
          files.forEach((f) => fd.append('files', f));
          await api.upload(`/health/${saved.id}/documents`, fd);
        } catch {
          filesFailed = true;
        }
      }

      let templateSaved = false;
      if (isVaccine && saveAsTemplate && !values.vaccineTemplateId && values.vaccineName.trim()) {
        const interval =
          isValidIsoDate(values.nextDueDate) && isValidIsoDate(values.recordDate)
            ? diffDays(values.recordDate, values.nextDueDate)
            : 0;
        try {
          await api.post('/settings/vaccine-templates', {
            name: values.vaccineName.trim(),
            species: speciesOf(target?.kind ?? 'cow'),
            repeatIntervalDays: interval > 0 ? interval : null,
            notes: '',
          });
          templateSaved = true;
        } catch {
          /* already saved under this name: nothing to do */
        }
      }
      return { saved, filesFailed, templateSaved };
    },
    onSuccess: ({ saved, filesFailed, templateSaved }) => {
      void invalidateHealth(qc);
      if (templateSaved) void qc.invalidateQueries({ queryKey: keys.vaccineTemplates });
      if (filesFailed) toast.warning(t.dialog.savedFilesFailed);
      else toast.success(record ? t.dialog.savedEdit : t.dialog.savedAdd);
      if (templateSaved) toast.success(t.templateSaved);
      onSaved?.(saved);
      onOpenChange(false);
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
      else toast.error(errorMessage(err, t.dialog.fixFields));
    },
  });

  const removeDoc = useMutation({
    mutationFn: (id: number) => api.delete(`/documents/${id}`),
    onSuccess: (_r, id) => {
      setExisting((docs) => docs.filter((d) => d.id !== id));
      setDocToDelete(null);
      void invalidateHealth(qc);
      toast.success(t.docs.deleted);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const title = record
    ? t.dialog.editTitle
    : currentKind === 'VACCINATION'
      ? t.dialog.addVaccineTitle
      : currentKind === 'TREATMENT'
        ? t.dialog.addTreatmentTitle
        : t.dialog.addVisitTitle;

  return (
    <>
      <DialogHeader className="px-6 pt-6 pb-3">
        <DialogTitle className="pr-8 text-lg">{title}</DialogTitle>
        <DialogDescription>{t.dialog.description}</DialogDescription>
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
          {locked ? (
            <div className="rounded-2xl bg-forest-50 px-4 py-3 text-sm">
              <span className="text-muted-foreground">{t.animal}: </span>
              <span className="font-semibold text-forest-900">{target?.label}</span>
            </div>
          ) : (
            <AnimalPickerField value={target} onChange={pickTarget} error={errors.cowId?.message} />
          )}

          <FormField label={t.dialog.kind}>
            <SegmentedChoice
              aria-label={t.dialog.kind}
              columns="grid-cols-1 sm:grid-cols-3"
              value={currentKind}
              onChange={(k) => setValue('kind', k, { shouldValidate: true })}
              options={KIND_OPTIONS}
            />
          </FormField>

          {currentKind === 'VACCINATION' ? (
            <VaccineFields
              species={speciesOf(target?.kind ?? 'cow')}
              nextDueTouched={nextDueTouched}
              saveAsTemplate={saveAsTemplate}
              onSaveAsTemplateChange={setSaveAsTemplate}
            />
          ) : (
            <TreatmentFields isCow={isCow} />
          )}

          <section className="space-y-3">
            <h3 className="font-heading text-base font-semibold text-forest-900">{t.docs.title}</h3>
            {existing.length > 0 && (
              <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" aria-label={t.docs.existing}>
                {existing.map((d, i) => (
                  <li key={d.id} className="relative overflow-hidden rounded-2xl border bg-card">
                    <button
                      type="button"
                      onClick={() => setViewer(i)}
                      aria-label={`${t.docs.open}: ${d.title}`}
                      className="block aspect-[4/3] w-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {isPdf(d.mime) || !d.hasThumb ? (
                        <span className="grid size-full place-items-center bg-red-50 text-red-700">
                          <FileText className="size-7" />
                        </span>
                      ) : (
                        <img src={documentThumbUrl(d.id)} alt="" loading="lazy" className="size-full object-cover" />
                      )}
                    </button>
                    <p className="truncate px-2.5 py-1.5 text-xs font-medium">{d.title}</p>
                    <button
                      type="button"
                      aria-label={t.docs.delete}
                      onClick={() => setDocToDelete(d.id)}
                      className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-white/95 text-destructive shadow-soft"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <DocumentPicker files={files} onChange={setFiles} max={10 - existing.length} disabled={save.isPending} />
          </section>
          </div>

          <DialogFooter className="gap-2 border-t px-6 py-4 sm:gap-2">
            <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)} disabled={save.isPending}>
              {t.dialog.cancel}
            </Button>
            <Button type="submit" size="lg" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" />}
              {save.isPending ? t.dialog.saving : record ? t.dialog.saveChanges : t.dialog.save}
            </Button>
          </DialogFooter>
        </form>
      </FormProvider>

      <DocumentViewer documents={existing} index={viewer} onIndexChange={setViewer} />
      <ConfirmDialog
        open={docToDelete !== null}
        onOpenChange={(o) => !o && setDocToDelete(null)}
        title={t.docs.deleteTitle}
        description={t.docs.deleteDescription}
        loading={removeDoc.isPending}
        onConfirm={() => docToDelete !== null && removeDoc.mutate(docToDelete)}
      />
    </>
  );
}
