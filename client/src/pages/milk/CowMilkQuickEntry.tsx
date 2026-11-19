import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { milkEntriesSchema, sq, todayIso } from '@kopeja/shared';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { keys } from '@/lib/queries';
import { parseDecimal, toInput } from './milkUtils';

const t = sq.milk.tab;
const e = sq.milk.entry;

interface Props {
  cowId: number;
  /** Today's saved values, if any. */
  initial: { morningL: number | null; eveningL: number | null };
}

/** Small "Regjistro sot" form on the cow's Qumështi tab. */
export function CowMilkQuickEntry({ cowId, initial }: Props) {
  const qc = useQueryClient();
  const [morning, setMorning] = useState(toInput(initial.morningL));
  const [evening, setEvening] = useState(toInput(initial.eveningL));
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: (body: { date: string; entries: { cowId: number; morningL: number | null; eveningL: number | null }[] }) =>
      api.put('/milk/entries', body),
    onSuccess: () => {
      toast.success(t.quickSaved);
      void qc.invalidateQueries({ queryKey: keys.milk });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
    },
    onError: (err) => setError(errorMessage(err)),
  });

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const pm = parseDecimal(morning);
    const pe = parseDecimal(evening);
    if (pm === null && pe === null) return setError(t.quickNeedValue);
    const result = milkEntriesSchema.safeParse({ date: todayIso(), entries: [{ cowId, morningL: pm, eveningL: pe }] });
    if (!result.success) return setError(result.error.issues[0]?.message ?? null);
    setError(null);
    save.mutate(result.data);
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-3xl border bg-card p-4 shadow-soft sm:p-6">
      <h3 className="font-heading text-lg font-semibold text-forest-900">{t.quickTitle}</h3>
      <p className="mb-4 text-sm text-muted-foreground">{t.quickDescription}</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <FormField label={`${e.morning} (${e.litersHint})`} htmlFor="quick-morning">
          <Input id="quick-morning" inputMode="decimal" autoComplete="off" placeholder="0,0" value={morning} onChange={(ev) => setMorning(ev.target.value)} className="h-12 text-center text-lg font-semibold md:text-lg" />
        </FormField>
        <FormField label={`${e.evening} (${e.litersHint})`} htmlFor="quick-evening">
          <Input id="quick-evening" inputMode="decimal" autoComplete="off" placeholder="0,0" value={evening} onChange={(ev) => setEvening(ev.target.value)} className="h-12 text-center text-lg font-semibold md:text-lg" />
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
