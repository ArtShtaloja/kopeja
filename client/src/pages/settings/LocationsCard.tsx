import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { locationSchema, sq, type LocationDTO, type LocationValues } from '@kopeja/shared';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorState } from '@/components/shared/ErrorState';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { keys } from '@/lib/queries';
import { SettingsCard } from './SettingsCard';

const t = sq.settings.locations;

function usage(l: LocationDTO): string {
  const parts: string[] = [];
  if (l.cowCount > 0) parts.push(t.usage.cows(l.cowCount));
  if (l.flockCount > 0) parts.push(t.usage.flocks(l.flockCount));
  return parts.length ? parts.join(', ') : t.usage.free;
}

function useRefreshLocations() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: keys.locations });
    void qc.invalidateQueries({ queryKey: keys.lists });
  };
}

function AddLocationForm() {
  const refresh = useRefreshLocations();
  const form = useForm<LocationValues>({ resolver: zodResolver(locationSchema), defaultValues: { name: '' } });
  const { register, handleSubmit, setError, reset, formState } = form;

  const add = useMutation({
    mutationFn: (v: LocationValues) => api.post<LocationDTO>('/settings/locations', v),
    onSuccess: (loc) => {
      reset({ name: '' });
      refresh();
      toast.success(t.added(loc.name));
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <form onSubmit={handleSubmit((v) => add.mutate(v))} noValidate className="mb-4">
      <FormField label={t.addLabel} htmlFor="newLocation" error={formState.errors.name?.message}>
        <div className="flex gap-2">
          <Input
            id="newLocation"
            placeholder={t.addPlaceholder}
            autoComplete="off"
            aria-invalid={!!formState.errors.name}
            {...register('name')}
          />
          <Button type="submit" size="lg" disabled={add.isPending} className="shrink-0">
            {add.isPending ? <Loader2 className="animate-spin" /> : <Plus />} {sq.common.actions.add}
          </Button>
        </div>
      </FormField>
    </form>
  );
}

function RenameDialog({ location, onClose }: { location: LocationDTO | null; onClose: () => void }) {
  const refresh = useRefreshLocations();
  const form = useForm<LocationValues>({
    resolver: zodResolver(locationSchema),
    values: { name: location?.name ?? '' },
  });
  const { register, handleSubmit, setError, formState } = form;

  const rename = useMutation({
    mutationFn: (v: LocationValues) => api.put(`/settings/locations/${location!.id}`, v),
    onSuccess: () => {
      refresh();
      toast.success(t.rename.done);
      onClose();
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <Dialog open={!!location} onOpenChange={(o) => !o && !rename.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{t.rename.title}</DialogTitle>
          <DialogDescription>{t.rename.description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((v) => rename.mutate(v))} noValidate className="space-y-4">
          <FormField label={t.rename.label} htmlFor="renameLocation" required error={formState.errors.name?.message}>
            <Input id="renameLocation" autoComplete="off" aria-invalid={!!formState.errors.name} {...register('name')} />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={onClose} disabled={rename.isPending}>
              {sq.common.actions.cancel}
            </Button>
            <Button type="submit" size="lg" disabled={rename.isPending}>
              {rename.isPending && <Loader2 className="animate-spin" />}
              {sq.common.actions.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function LocationsCard() {
  const refresh = useRefreshLocations();
  const list = useQuery({ queryKey: keys.locations, queryFn: () => api.get<LocationDTO[]>('/settings/locations') });
  const [renaming, setRenaming] = useState<LocationDTO | null>(null);
  const [deleting, setDeleting] = useState<LocationDTO | null>(null);

  const remove = useMutation({
    mutationFn: (l: LocationDTO) => api.delete(`/settings/locations/${l.id}`),
    onSuccess: () => {
      refresh();
      toast.success(t.remove.done);
      setDeleting(null);
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  function askDelete(l: LocationDTO) {
    const used = l.cowCount + l.flockCount;
    if (used > 0) {
      // Same rule as the server: a place that still has animals cannot be removed.
      toast.error(t.remove.inUse(l.name, used));
      return;
    }
    setDeleting(l);
  }

  return (
    <SettingsCard
      icon={MapPin}
      title={t.title}
      description={t.description}
    >
      <AddLocationForm />

      {list.isPending ? (
        <div className="space-y-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-2xl" />
          ))}
        </div>
      ) : list.isError ? (
        <ErrorState message={t.loadFailed} onRetry={() => void list.refetch()} />
      ) : list.data.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-cream-100/60 p-5 text-center text-sm text-muted-foreground">
          {t.empty}
        </p>
      ) : (
        <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border">
          {list.data.map((l) => (
            <li key={l.id} className="flex items-center gap-2 py-2 pr-2 pl-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-forest-900">{l.name}</p>
                <p className="text-xs text-muted-foreground">{usage(l)}</p>
              </div>
              <Button variant="ghost" size="icon" aria-label={t.rename.aria(l.name)} onClick={() => setRenaming(l)}>
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive"
                aria-label={t.remove.aria(l.name)}
                onClick={() => askDelete(l)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <RenameDialog location={renaming} onClose={() => setRenaming(null)} />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={deleting ? t.remove.confirmTitle(deleting.name) : t.remove.confirmTitleFallback}
        description={t.remove.confirmDescription}
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </SettingsCard>
  );
}
