import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { locationSchema, type LocationDTO, type LocationValues } from '@kopeja/shared';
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

function usage(l: LocationDTO): string {
  const parts: string[] = [];
  if (l.cowCount > 0) parts.push(`${l.cowCount} lopë`);
  if (l.flockCount > 0) parts.push(`${l.flockCount} ${l.flockCount === 1 ? 'tufë' : 'tufa'}`);
  return parts.length ? parts.join(', ') : 'E lirë';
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
      toast.success(`"${loc.name}" u shtua.`);
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  return (
    <form onSubmit={handleSubmit((v) => add.mutate(v))} noValidate className="mb-4">
      <FormField label="Shto vendndodhje të re" htmlFor="newLocation" error={formState.errors.name?.message}>
        <div className="flex gap-2">
          <Input
            id="newLocation"
            placeholder="p.sh. Stalla 3 ose Kokoshnjarja 2"
            autoComplete="off"
            aria-invalid={!!formState.errors.name}
            {...register('name')}
          />
          <Button type="submit" size="lg" disabled={add.isPending} className="shrink-0">
            {add.isPending ? <Loader2 className="animate-spin" /> : <Plus />} Shto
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
      toast.success('Emri u ndryshua.');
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
          <DialogTitle className="font-heading text-xl">Ndrysho emrin</DialogTitle>
          <DialogDescription>Kafshët dhe tufat që janë këtu do të mbeten në të njëjtin vend, me emrin e ri.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((v) => rename.mutate(v))} noValidate className="space-y-4">
          <FormField label="Emri" htmlFor="renameLocation" required error={formState.errors.name?.message}>
            <Input id="renameLocation" autoComplete="off" aria-invalid={!!formState.errors.name} {...register('name')} />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={onClose} disabled={rename.isPending}>
              Anulo
            </Button>
            <Button type="submit" size="lg" disabled={rename.isPending}>
              {rename.isPending && <Loader2 className="animate-spin" />}
              Ruaj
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
      toast.success('Vendndodhja u fshi.');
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
      toast.error(`"${l.name}" përdoret nga ${used} kafshë/tufa. Zhvendosini ato më parë, pastaj fshijeni.`);
      return;
    }
    setDeleting(l);
  }

  return (
    <SettingsCard
      icon={MapPin}
      title="Vendndodhjet"
      description="Stallat dhe kokoshnjaret e fermës. I zgjidhni kur shtoni një lopë ose një tufë."
    >
      <AddLocationForm />

      {list.isPending ? (
        <div className="space-y-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-2xl" />
          ))}
        </div>
      ) : list.isError ? (
        <ErrorState message="Vendndodhjet nuk u ngarkuan." onRetry={() => void list.refetch()} />
      ) : list.data.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-cream-100/60 p-5 text-center text-sm text-muted-foreground">
          Ende nuk keni asnjë vendndodhje. Shtoni të parën më sipër, p.sh. "Stalla 1".
        </p>
      ) : (
        <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border">
          {list.data.map((l) => (
            <li key={l.id} className="flex items-center gap-2 py-2 pr-2 pl-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-forest-900">{l.name}</p>
                <p className="text-xs text-muted-foreground">{usage(l)}</p>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Ndrysho emrin e "${l.name}"`} onClick={() => setRenaming(l)}>
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive"
                aria-label={`Fshij "${l.name}"`}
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
        title={deleting ? `Të fshihet "${deleting.name}"?` : 'Të fshihet vendndodhja?'}
        description="Vendndodhja hiqet nga lista. Asnjë kafshë nuk preket, sepse nuk përdoret nga asnjë."
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </SettingsCard>
  );
}
