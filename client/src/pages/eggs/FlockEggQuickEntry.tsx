import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { eggEntriesSchema, sq, todayIso } from '@kopeja/shared';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { keys } from '@/lib/queries';
import { parseInteger } from '@/pages/milk/milkUtils';
import { validateEggRow } from './eggUtils';

const t = sq.eggs.tab;
const e = sq.eggs.entry;

interface Props {
  flockId: number;
  initial: { eggsTotal: number | null; eggsBroken: number | null };
}

/** Small "Regjistro sot" form on the flock's Vezët tab. */
export function FlockEggQuickEntry({ flockId, initial }: Props) {
  const qc = useQueryClient();
  const [total, setTotal] = useState(initial.eggsTotal === null ? '' : String(initial.eggsTotal));
  const [broken, setBroken] = useState(initial.eggsBroken === null ? '' : String(initial.eggsBroken));
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: (body: unknown) => api.put('/eggs/entries', body),
    onSuccess: () => {
      toast.success(t.quickSaved);
      void qc.invalidateQueries({ queryKey: keys.eggs });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
    },
    onError: (err) => setError(errorMessage(err)),
  });

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const pt = parseInteger(total);
    const pb = parseInteger(broken);
    const problem = pt === null ? e.needTotal : validateEggRow(pt, pb);
    if (problem) return setError(problem);
    const result = eggEntriesSchema.safeParse({ date: todayIso(), entries: [{ flockId, eggsTotal: pt, eggsBroken: pb ?? 0 }] });
    if (!result.success) return setError(result.error.issues[0]?.message ?? null);
    setError(null);
    save.mutate(result.data);
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-3xl border bg-card p-4 shadow-soft sm:p-6">
      <h3 className="font-heading text-lg font-semibold text-forest-900">{t.quickTitle}</h3>
      <p className="mb-4 text-sm text-muted-foreground">{t.quickDescription}</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <FormField label={e.total} htmlFor="quick-eggs">
          <Input id="quick-eggs" inputMode="numeric" autoComplete="off" placeholder="0" value={total} onChange={(ev) => setTotal(ev.target.value)} className="h-12 text-center text-lg font-semibold md:text-lg" />
        </FormField>
        <FormField label={e.broken} htmlFor="quick-broken">
          <Input id="quick-broken" inputMode="numeric" autoComplete="off" placeholder="0" value={broken} onChange={(ev) => setBroken(ev.target.value)} className="h-12 text-center text-lg font-semibold md:text-lg" />
        </FormField>
        <Button type="submit" size="lg" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {t.quickSave}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
