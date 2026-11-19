import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { z } from 'zod';
import {
  DOC_TYPE_LABELS,
  documentMetaSchema,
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
import { keys } from '@/lib/queries';
import { DocumentPicker } from './DocumentPicker';

type MetaInput = z.input<typeof documentMetaSchema>;
type MetaOutput = z.output<typeof documentMetaSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: 'cow' | 'flock';
  id: number;
  /** Files already chosen (for example dropped on the panel). */
  initialFiles?: File[];
}

const EMPTY: MetaInput = { title: '', docType: 'OTHER', docDate: '', notes: '' };

/** Upload general documents (passport, registration, purchase papers ...) for a cow or a flock. */
export function DocumentUploadDialog({ open, onOpenChange, kind, id, initialFiles }: Props) {
  const qc = useQueryClient();
  const [files, setFiles] = useState<File[]>([]);
  const [filesError, setFilesError] = useState<string | null>(null);

  const form = useForm<MetaInput, unknown, MetaOutput>({ resolver: zodResolver(documentMetaSchema), defaultValues: EMPTY });
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = form;

  // Start fresh every time the dialog opens (and pick up files dropped on the panel).
  useEffect(() => {
    if (open) {
      reset(EMPTY);
      setFiles(initialFiles ?? []);
      setFilesError(null);
    }
  }, [open, initialFiles, reset]);

  const upload = useMutation({
    mutationFn: (v: MetaOutput) => {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      fd.append('title', v.title ?? '');
      fd.append('docType', v.docType);
      fd.append('docDate', v.docDate ?? '');
      fd.append('notes', v.notes ?? '');
      return api.upload<DocumentDTO[]>(`/${kind === 'cow' ? 'cows' : 'flocks'}/${id}/documents`, fd);
    },
    onSuccess: (list) => {
      const added = files.length;
      qc.setQueryData(keys.documents(kind, id), list);
      void qc.invalidateQueries({ queryKey: kind === 'cow' ? keys.cowEvents(id) : keys.flockEvents(id) });
      toast.success(sq.documents.upload.success(added));
      onOpenChange(false);
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err, sq.documents.upload.error));
    },
  });

  function submit(values: MetaOutput) {
    if (files.length === 0) {
      setFilesError(sq.documents.upload.filesRequired);
      return;
    }
    setFilesError(null);
    upload.mutate(values);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !upload.isPending && onOpenChange(o)}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{sq.documents.upload.title}</DialogTitle>
          <DialogDescription>{sq.documents.upload.description}</DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit(submit)} className="space-y-5">
          <FormField label={sq.documents.upload.filesLabel} required error={filesError ?? undefined}>
            <DocumentPicker
              files={files}
              onChange={(f) => {
                setFiles(f);
                if (f.length) setFilesError(null);
              }}
              disabled={upload.isPending}
            />
          </FormField>

          <FormField
            label={sq.documents.upload.titleLabel}
            htmlFor="doc-upload-title"
            hint={sq.documents.upload.titleHint}
            error={errors.title?.message}
          >
            <Input
              id="doc-upload-title"
              autoComplete="off"
              placeholder={sq.documents.upload.titlePlaceholder}
              aria-invalid={!!errors.title}
              {...register('title')}
            />
          </FormField>

          <FormField label={sq.documents.upload.typeLabel} error={errors.docType?.message}>
            <Controller
              control={control}
              name="docType"
              render={({ field }) => (
                <SegmentedChoice
                  aria-label={sq.documents.upload.typeLabel}
                  columns="grid-cols-2 sm:grid-cols-3"
                  value={field.value ?? 'OTHER'}
                  onChange={field.onChange}
                  options={toOptions(DOC_TYPE_LABELS)}
                />
              )}
            />
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label={sq.documents.upload.dateLabel}
              htmlFor="doc-upload-date"
              hint={sq.documents.upload.dateHint}
              error={errors.docDate?.message}
            >
              <Controller
                control={control}
                name="docDate"
                render={({ field }) => (
                  <DateInput
                    id="doc-upload-date"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={!!errors.docDate}
                    max={todayIso()}
                  />
                )}
              />
            </FormField>
          </div>

          <FormField label={sq.documents.upload.notesLabel} htmlFor="doc-upload-notes" error={errors.notes?.message}>
            <Textarea
              id="doc-upload-notes"
              rows={3}
              placeholder={sq.documents.upload.notesPlaceholder}
              {...register('notes')}
            />
          </FormField>

          {upload.isPending && (
            <p role="status" className="flex items-center gap-2 text-sm font-medium text-forest-700">
              <Loader2 className="size-4 animate-spin" /> {sq.documents.upload.uploadingHint}
            </p>
          )}

          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={upload.isPending}>
              {sq.documents.upload.cancel}
            </Button>
            <Button type="submit" disabled={upload.isPending}>
              {upload.isPending && <Loader2 className="animate-spin" />}
              {upload.isPending ? sq.documents.upload.submitting : sq.documents.upload.submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
