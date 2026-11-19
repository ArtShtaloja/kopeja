import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Trash2, Wheat } from 'lucide-react';
import { toast } from 'sonner';
import { feedTypeSchema, sq, type FeedTypeDTO, type FeedTypeValues } from '@kopeja/shared';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorState } from '@/components/shared/ErrorState';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { keys, useFeedTypes } from '@/lib/queries';
import { fmtPrice } from '@/pages/feeding/feedingUtils';
import { SettingsCard } from './SettingsCard';

const t = sq.feeding.feedTypes;

const priceText = (n: number | null) => (n === null ? '' : String(n).replace('.', ','));

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: keys.feedTypes });
    void qc.invalidateQueries({ queryKey: keys.feeding });
  };
}

/** Name + price-per-kg inputs shared by the "add" form and the "edit" dialog. */
function PriceInput({ id, invalid, ...rest }: React.ComponentProps<typeof Input> & { invalid?: boolean }) {
  return (
    <div className="relative">
      <Input id={id} inputMode="decimal" autoComplete="off" placeholder={t.pricePlaceholder} className="pr-16" aria-invalid={invalid || undefined} {...rest} />
      <span className="pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center text-sm font-semibold text-muted-foreground">{t.priceSuffix}</span>
    </div>
  );
}

function AddFeedForm() {
  const refresh = useRefresh();
  const form = useForm<FeedTypeValues>({ resolver: zodResolver(feedTypeSchema), defaultValues: { name: '', pricePerKg: '' } });
  const { register, handleSubmit, setError, reset, formState } = form;

  const add = useMutation({
    mutationFn: (v: FeedTypeValues) => api.post<FeedTypeDTO>('/settings/feed-types', v),
    onSuccess: (f) => {
      reset({ name: '', pricePerKg: '' });
      refresh();
      toast.success(t.added(f.name));
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <form onSubmit={handleSubmit((v) => add.mutate(v))} noValidate className="mb-5">
      <p className="mb-1.5 text-sm font-semibold text-forest-900">{t.addLabel}</p>
      <div className="grid gap-2 sm:grid-cols-[1fr_11rem_auto]">
        <FormField label={t.nameLabel} htmlFor="feed-name" error={formState.errors.name?.message} className="[&>label]:sr-only">
          <Input id="feed-name" placeholder={t.namePlaceholder} autoComplete="off" aria-invalid={!!formState.errors.name} {...register('name')} />
        </FormField>
        <FormField label={t.priceLabel} htmlFor="feed-price" error={formState.errors.pricePerKg?.message} className="[&>label]:sr-only">
          <PriceInput id="feed-price" invalid={!!formState.errors.pricePerKg} {...register('pricePerKg')} />
        </FormField>
        <div className="sm:pt-0">
          <Button type="submit" size="lg" disabled={add.isPending} className="w-full shrink-0 sm:w-auto">
            {add.isPending ? <Loader2 className="animate-spin" /> : <Plus />} {sq.feeding.common.add}
          </Button>
        </div>
      </div>
    </form>
  );
}

function EditFeedDialog({ feed, onClose }: { feed: FeedTypeDTO | null; onClose: () => void }) {
  return (
    <Dialog open={!!feed} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">{feed && <EditForm key={feed.id} feed={feed} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function EditForm({ feed, onClose }: { feed: FeedTypeDTO; onClose: () => void }) {
  const refresh = useRefresh();
  const form = useForm<FeedTypeValues>({
    resolver: zodResolver(feedTypeSchema),
    defaultValues: { name: feed.name, pricePerKg: priceText(feed.pricePerKg) },
  });
  const { register, handleSubmit, setError, formState } = form;

  const save = useMutation({
    mutationFn: (v: FeedTypeValues) => api.put<FeedTypeDTO>(`/settings/feed-types/${feed.id}`, v),
    onSuccess: () => {
      toast.success(t.updated);
      refresh();
      onClose();
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t.editTitle}</DialogTitle>
        <DialogDescription>{t.editDescription}</DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate className="space-y-4">
        <FormField label={t.nameLabel} htmlFor="edit-feed-name" required error={formState.errors.name?.message}>
          <Input id="edit-feed-name" autoComplete="off" aria-invalid={!!formState.errors.name} {...register('name')} />
        </FormField>
        <FormField label={t.priceLabel} htmlFor="edit-feed-price" error={formState.errors.pricePerKg?.message}>
          <PriceInput id="edit-feed-price" invalid={!!formState.errors.pricePerKg} {...register('pricePerKg')} />
        </FormField>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
            {sq.feeding.common.cancel}
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {sq.feeding.common.save}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

/** Feed types (sanë, misër, silazh, koncentrat…) with an optional price per kg. */
export function FeedTypesCard() {
  const list = useFeedTypes();
  const refresh = useRefresh();
  const [editing, setEditing] = useState<FeedTypeDTO | null>(null);
  const [deleting, setDeleting] = useState<FeedTypeDTO | null>(null);

  const remove = useMutation({
    mutationFn: (f: FeedTypeDTO) => api.delete(`/settings/feed-types/${f.id}`),
    onSuccess: () => {
      toast.success(t.deleted);
      refresh();
      setDeleting(null);
    },
    // e.g. "Ky ushqim përdoret në 2 plan(e)…" from the server
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  return (
    <SettingsCard icon={Wheat} title={t.title} description={t.description}>
      <AddFeedForm />

      <h3 className="mb-2 font-sans text-sm font-semibold text-forest-900">{t.listTitle}</h3>
      {list.isPending ? (
        <div className="space-y-2" aria-busy="true">
          <Skeleton className="h-14 rounded-2xl" />
          <Skeleton className="h-14 rounded-2xl" />
        </div>
      ) : list.isError ? (
        <ErrorState message={t.loadError} onRetry={() => void list.refetch()} />
      ) : list.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.empty}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border">
          {list.data.map((f) => (
            <li key={f.id} className="flex items-center gap-2 bg-card px-3.5 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{f.name}</p>
                <p className="text-sm text-muted-foreground">
                  {f.pricePerKg !== null ? t.price(fmtPrice(f.pricePerKg).replace(' €', '')) : sq.feeding.common.noPrice}
                  {' · '}
                  {f.planCount > 0 ? t.usedIn(f.planCount) : t.unused}
                </p>
              </div>
              <Button variant="ghost" size="icon" aria-label={t.editAria(f.name)} onClick={() => setEditing(f)}>
                <Pencil />
              </Button>
              <Button variant="ghost" size="icon" aria-label={t.deleteAria(f.name)} onClick={() => setDeleting(f)}>
                <Trash2 className="text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <EditFeedDialog feed={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={deleting ? t.deleteTitle(deleting.name) : ''}
        description={t.deleteText}
        confirmLabel={sq.feeding.common.delete}
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </SettingsCard>
  );
}
