import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { z } from 'zod';
import {
  DOC_TYPE_LABELS,
  documentEditSchema,
  sq,
  todayIso,
  toOptions,
  type DocumentDTO,
} from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { FormField } from '@/components/shared/FormField';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';

type EditInput = z.input<typeof documentEditSchema>;
type EditOutput = z.output<typeof documentEditSchema>;

interface Props {
  doc: DocumentDTO | null;
  onClose: () => void;
  /** Called after a successful save so the parent can refresh its lists. */
  onSaved: () => void;
}

/** Rename a document and change its type, date and notes (the file itself never changes). */
export function DocumentEditDialog({ doc, onClose, onSaved }: Props) {
  const qc = useQueryClient();
  const form = useForm<EditInput, unknown, EditOutput>({
    resolver: zodResolver(documentEditSchema),
    values: {
      title: doc?.title ?? '',
      docType: doc?.docType ?? 'OTHER',
      docDate: doc?.docDate ?? '',
      notes: doc?.notes ?? '',
    },
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = form;

  const save = useMutation({
    mutationFn: (v: EditOutput) => api.put<DocumentDTO>(`/documents/${doc!.id}`, v),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['documents'] });
      void qc.invalidateQueries({ queryKey: ['health'] });
      toast.success(sq.documents.edit.saved);
      onSaved();
      onClose();
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <Dialog open={!!doc} onOpenChange={(o) => !o && !save.isPending && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{sq.documents.edit.title}</DialogTitle>
          <DialogDescription>{sq.documents.edit.description}</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-5">
          <FormField label={sq.documents.edit.titleLabel} htmlFor="doc-edit-title" required error={errors.title?.message}>
            <Input id="doc-edit-title" autoComplete="off" aria-invalid={!!errors.title} {...register('title')} />
          </FormField>

          <FormField label={sq.documents.edit.typeLabel} error={errors.docType?.message}>
            <Controller
              control={control}
              name="docType"
              render={({ field }) => (
                <SegmentedChoice
                  aria-label={sq.documents.edit.typeLabel}
                  columns="grid-cols-2 sm:grid-cols-3"
                  value={field.value ?? 'OTHER'}
                  onChange={field.onChange}
                  options={toOptions(DOC_TYPE_LABELS)}
                />
              )}
            />
          </FormField>

          <FormField label={sq.documents.edit.dateLabel} htmlFor="doc-edit-date" error={errors.docDate?.message}>
            <Controller
              control={control}
              name="docDate"
              render={({ field }) => (
                <DateInput
                  id="doc-edit-date"
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={!!errors.docDate}
                  max={todayIso()}
                />
              )}
            />
          </FormField>

          <FormField label={sq.documents.edit.notesLabel} htmlFor="doc-edit-notes" error={errors.notes?.message}>
            <Textarea id="doc-edit-notes" rows={3} {...register('notes')} />
          </FormField>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
              {sq.documents.edit.cancel}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" />}
              {sq.documents.edit.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
