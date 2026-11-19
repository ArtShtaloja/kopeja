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

const SPECIES_TEXT: Record<Species, { builtIn: readonly string[]; placeholder: string; empty: string }> = {
  COW: {
    builtIn: COW_BREEDS,
    placeholder: 'p.sh. Limousin',
    empty: 'Nuk keni shtuar asnjë racë lopësh.',
  },
  CHICKEN: {
    builtIn: CHICKEN_BREEDS,
    placeholder: 'p.sh. Ross 308',
    empty: 'Nuk keni shtuar asnjë racë pulash.',
  },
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
      toast.success(`Raca "${b.name}" u shtua.`);
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    },
  });

  const remove = useMutation({
    mutationFn: (b: BreedDTO) => api.delete(`/settings/breeds/${b.id}`),
    onSuccess: () => {
      refresh();
      toast.success('Raca u hoq nga lista.');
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
        <FormField label="Shto racë të re" htmlFor={`breed-${species}`} error={formState.errors.name?.message}>
          <div className="flex gap-2">
            <Input
              id={`breed-${species}`}
              placeholder={text.placeholder}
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

      <div>
        <h3 className="mb-2 font-sans text-sm font-semibold text-forest-900">Racat tuaja</h3>
        {list.isPending ? (
          <div className="flex gap-2" aria-busy="true">
            <Skeleton className="h-11 w-28 rounded-full" />
            <Skeleton className="h-11 w-24 rounded-full" />
          </div>
        ) : list.isError ? (
          <ErrorState message="Racat nuk u ngarkuan." onRetry={() => void list.refetch()} />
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
                  aria-label={`Hiq racën "${b.name}"`}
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
        <h3 className="mb-1 font-sans text-sm font-semibold text-forest-900">Racat e gatshme</h3>
        <p className="mb-2 text-sm text-muted-foreground">Këto janë gjithmonë në listë dhe nuk mund të hiqen.</p>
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
        title={deleting ? `Të hiqet raca "${deleting.name}"?` : 'Të hiqet raca?'}
        description="Kafshët që e kanë këtë racë nuk ndryshojnë. Raca thjesht hiqet nga lista e zgjedhjes."
        confirmLabel="Hiq"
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
      title="Racat e mia"
      description="Shtoni racat që nuk janë në listën e gatshme. Do të shfaqen te formularët dhe filtrat."
    >
      <Tabs defaultValue="COW" className="gap-5">
        <TabsList className="group-data-horizontal/tabs:h-auto w-full rounded-2xl bg-secondary/70 p-1 sm:max-w-xs" aria-label="Lloji i kafshës">
          <TabsTrigger value="COW" className={TRIGGER}>
            Lopë
          </TabsTrigger>
          <TabsTrigger value="CHICKEN" className={TRIGGER}>
            Pula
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
