import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Loader2, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { MAX_PHOTOS_PER_COW, sq, type CowDetail } from '@kopeja/shared';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { cowPhotoUrl, keys } from '@/lib/queries';
import { PhotoButtons } from './PhotoButtons';
import { checkImageFiles } from './photoUtils';

interface Props {
  cow: CowDetail;
  /** Show upload / make-main / delete controls. */
  editable?: boolean;
}

/** Photo gallery for a saved cow: enlarge, add (gallery or camera), choose main photo, delete. */
export function CowPhotoManager({ cow, editable = true }: Props) {
  const qc = useQueryClient();
  const [viewer, setViewer] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<number | null>(null);

  function applyResult(updated: CowDetail) {
    qc.setQueryData(keys.cow(cow.id), updated);
    void qc.invalidateQueries({ queryKey: ['cows', 'list'] });
    void qc.invalidateQueries({ queryKey: keys.cowEvents(cow.id) });
    void qc.invalidateQueries({ queryKey: keys.dashboard });
  }

  const upload = useMutation({
    mutationFn: (files: File[]) => {
      const form = new FormData();
      files.forEach((f) => form.append('photos', f));
      return api.upload<CowDetail>(`/cows/${cow.id}/photos`, form);
    },
    onSuccess: (c) => {
      applyResult(c);
      toast.success(sq.cows.photos.uploaded);
    },
    onError: (e) => toast.error(errorMessage(e, sq.cows.photos.uploadFailed)),
  });

  const makeMain = useMutation({
    mutationFn: (photoId: number) => api.put<CowDetail>(`/cows/${cow.id}/photos/${photoId}/main`),
    onSuccess: (c) => {
      applyResult(c);
      toast.success(sq.cows.photos.mainChanged);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (photoId: number) => api.delete<CowDetail>(`/cows/${cow.id}/photos/${photoId}`),
    onSuccess: (c) => {
      applyResult(c);
      setToDelete(null);
      toast.success(sq.cows.photos.deleted);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  function add(chosen: File[]) {
    const { accepted, errors } = checkImageFiles(chosen);
    errors.forEach((e) => toast.error(e));
    if (cow.photos.length + accepted.length > MAX_PHOTOS_PER_COW) {
      return toast.error(sq.cows.photos.tooManyCow(MAX_PHOTOS_PER_COW));
    }
    if (accepted.length) upload.mutate(accepted);
  }

  const photos = cow.photos;
  const current = viewer !== null ? photos[viewer] : undefined;

  return (
    <div className="space-y-4">
      {photos.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-muted/40 px-4 py-6 text-center text-sm text-muted-foreground">
          {sq.cows.photos.empty}
          {editable && sq.cows.photos.emptyEditableHint}
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.id} className="relative aspect-square overflow-hidden rounded-2xl border bg-muted">
              <button
                type="button"
                onClick={() => setViewer(i)}
                aria-label={sq.cows.photos.openAria(i + 1)}
                className="size-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <img src={cowPhotoUrl(p.id, true)} alt="" loading="lazy" className="size-full object-cover" />
              </button>
              {i === 0 && (
                <span className="pointer-events-none absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-forest-700 px-2 py-0.5 text-[0.7rem] font-semibold text-white">
                  <Star className="size-3 fill-current" /> {sq.cows.photos.main}
                </span>
              )}
              {editable && (
                <div className="absolute right-1.5 bottom-1.5 flex gap-1.5">
                  {i > 0 && (
                    <button
                      type="button"
                      aria-label={sq.cows.photos.makeMainAria}
                      disabled={makeMain.isPending}
                      onClick={() => makeMain.mutate(p.id)}
                      className="grid size-8 place-items-center rounded-full bg-white/95 text-forest-800 shadow-soft"
                    >
                      <Star className="size-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={sq.cows.photos.deleteAria}
                    onClick={() => setToDelete(p.id)}
                    className="grid size-8 place-items-center rounded-full bg-white/95 text-destructive shadow-soft"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editable && (
        <div className="space-y-2">
          <PhotoButtons onFiles={add} disabled={upload.isPending || photos.length >= MAX_PHOTOS_PER_COW} />
          {upload.isPending && (
            <p className="flex items-center gap-2 text-sm font-medium text-forest-700">
              <Loader2 className="size-4 animate-spin" /> {sq.cows.photos.uploading}
            </p>
          )}
        </div>
      )}

      {/* Enlarged view */}
      <Dialog open={viewer !== null} onOpenChange={(o) => !o && setViewer(null)}>
        <DialogContent className="max-w-3xl gap-3 p-3 sm:p-4">
          <DialogTitle className="sr-only">{sq.cows.photos.viewerTitle}</DialogTitle>
          <DialogDescription className="sr-only">{sq.cows.photos.viewerDescription}</DialogDescription>
          {current && (
            <div className="relative">
              <img
                src={cowPhotoUrl(current.id)}
                alt={cow.name ?? cow.earTag}
                className="max-h-[75dvh] w-full rounded-2xl bg-muted object-contain"
              />
              {photos.length > 1 && viewer !== null && (
                <>
                  <button
                    type="button"
                    aria-label={sq.cows.photos.previous}
                    onClick={() => setViewer((viewer - 1 + photos.length) % photos.length)}
                    className="absolute top-1/2 left-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow-soft"
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    type="button"
                    aria-label={sq.cows.photos.next}
                    onClick={() => setViewer((viewer + 1) % photos.length)}
                    className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow-soft"
                  >
                    <ChevronRight />
                  </button>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={sq.cows.photos.confirmDeleteTitle}
        description={sq.cows.photos.confirmDeleteDescription}
        loading={remove.isPending}
        onConfirm={() => toDelete !== null && remove.mutate(toDelete)}
      />
    </div>
  );
}
