import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Dna, Loader2, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  CHICKEN_BREEDS,
  COW_BREEDS,
  breedSchema,
  sq,
  type BreedDTO,
  type BreedValues,
  type Species,
} from '@kopeja/shared';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorState } from '@/components/shared/ErrorState';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api';
import { applyServerErrors, errorMessage } from '@/lib/forms';
import { keys } from '@/lib/queries';
import { SettingsCard } from './SettingsCard';

const t = sq.settings.breeds;

const SPECIES_TEXT: Record<Species, { builtIn: readonly string[]; placeholder: string; empty: string }> = {
  COW: { builtIn: COW_BREEDS, placeholder: t.placeholder.cows, empty: t.emptyMine.cows },
  CHICKEN: { builtIn: CHICKEN_BREEDS, placeholder: t.placeholder.chickens, empty: t.emptyMine.chickens },
};

function BreedSection({ species }: { species: Species }) {
  const qc = useQueryClient();
  const text = SPECIES_TEXT[species];
  const list = useQuery({ queryKey: keys.breeds, queryFn: () => api.get<BreedDTO[]>('/settings/breeds') });
  const [deleting, setDeleting] = useState<BreedDTO | null>(null);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: keys.breeds });
    void qc.invalidateQueries({ queryKey: keys.lists });
  };

  const form = useForm<BreedValues>({ resolver: zodResolver(breedSchema), defaultValues: { name: '', species } });
  const { register, handleSubmit, setError, reset, formState } = form;

  const add = useMutation({
    mutationFn: (v: BreedValues) => api.post<BreedDTO>('/settings/breeds', { ...v, species }),
    onSuccess: (b) => {
      reset({ name: '', species });
      refresh();
      toast.success(t.added(b.name));
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  const remove = useMutation({
    mutationFn: (b: BreedDTO) => api.delete(`/settings/breeds/${b.id}`),
    onSuccess: () => {
      refresh();
      toast.success(t.removed);
      setDeleting(null);
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  const mine = (list.data ?? []).filter((b) => b.species === species);
  const builtIn = text.builtIn.filter((b) => b !== 'Tjetër');

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit((v) => add.mutate(v))} noValidate>
        <FormField label={t.addLabel} htmlFor={`breed-${species}`} error={formState.errors.name?.message}>
          <div className="flex gap-2">
            <Input
              id={`breed-${species}`}
              placeholder={text.placeholder}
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

      <div>
        <h3 className="mb-2 font-sans text-sm font-semibold text-forest-900">{t.mineHeading}</h3>
        {list.isPending ? (
          <div className="flex gap-2" aria-busy="true">
            <Skeleton className="h-11 w-28 rounded-full" />
            <Skeleton className="h-11 w-24 rounded-full" />
          </div>
        ) : list.isError ? (
          <ErrorState message={t.loadFailed} onRetry={() => void list.refetch()} />
        ) : mine.length === 0 ? (
          <p className="text-sm text-muted-foreground">{text.empty}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {mine.map((b) => (
              <li
                key={b.id}
                className="flex min-h-11 items-center gap-1 rounded-full border border-forest-200 bg-forest-50 pr-1 pl-4 text-sm font-semibold text-forest-800"
              >
                {b.name}
                <button
                  type="button"
                  onClick={() => setDeleting(b)}
                  aria-label={t.removeAria(b.name)}
                  className="grid size-9 place-items-center rounded-full text-forest-700 transition-colors hover:bg-forest-100 hover:text-destructive focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="mb-1 font-sans text-sm font-semibold text-forest-900">{t.builtInHeading}</h3>
        <p className="mb-2 text-sm text-muted-foreground">{t.builtInNote}</p>
        <ul className="flex flex-wrap gap-1.5">
          {builtIn.map((b) => (
            <li key={b} className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              {b}
            </li>
          ))}
        </ul>
      </div>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={deleting ? t.confirmTitle(deleting.name) : t.confirmTitleFallback}
        description={t.confirmDescription}
        confirmLabel={t.confirmLabel}
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </div>
  );
}

const TRIGGER =
  'h-11 flex-1 rounded-xl px-4 text-sm font-semibold data-active:bg-card data-active:text-forest-800 data-active:shadow-soft';

export function BreedsCard() {
  return (
    <SettingsCard
      icon={Dna}
      title={t.title}
      description={t.description}
    >
      <Tabs defaultValue="COW" className="gap-5">
        <TabsList className="group-data-horizontal/tabs:h-auto w-full rounded-2xl bg-secondary/70 p-1 sm:max-w-xs" aria-label={t.speciesAria}>
          <TabsTrigger value="COW" className={TRIGGER}>
            {t.species.cows}
          </TabsTrigger>
          <TabsTrigger value="CHICKEN" className={TRIGGER}>
            {t.species.chickens}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="COW">
          <BreedSection species="COW" />
        </TabsContent>
        <TabsContent value="CHICKEN">
          <BreedSection species="CHICKEN" />
        </TabsContent>
      </Tabs>
    </SettingsCard>
  );
}
