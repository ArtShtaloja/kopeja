import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { milkFarmTotalSchema, sq, type MilkSheetDTO } from '@kopeja/shared';
import { fmt } from '@/components/charts/chartUtils';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { keys } from '@/lib/queries';
import { parseDecimal, toInput } from './milkUtils';

const t = sq.milk.entry;

interface Props {
  date: string;
  sheet: MilkSheetDTO;
  onDirtyChange: (dirty: boolean) => void;
}

/** "Vetëm totali i ditës": one liters value for the whole farm. It wins over the sum of single cows. */
export function FarmTotalPanel({ date, sheet, onDirtyChange }: Props) {
  const qc = useQueryClient();
  const initialTotal = toInput(sheet.farmTotal?.totalL);
  const initialNotes = sheet.farmTotal?.notes ?? '';
  const [total, setTotal] = useState(initialTotal);
  const [notes, setNotes] = useState(initialNotes);
  const [errors, setErrors] = useState<{ totalL?: string; notes?: string }>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const dirty = total !== initialTotal || notes !== initialNotes;
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  function refresh() {
    void qc.invalidateQueries({ queryKey: keys.milk });
    void qc.invalidateQueries({ queryKey: keys.dashboard });
  }

  const save = useMutation({
    mutationFn: (body: { date: string; totalL: number; notes: string }) => api.put('/milk/farm-total', body),
    onSuccess: () => {
      toast.success(t.farmSaved);
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: () => api.delete(`/milk/farm-total?date=${date}`),
    onSuccess: () => {
      toast.success(t.farmDeleted);
      setConfirmDelete(false);
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseDecimal(total);
    const result = milkFarmTotalSchema.safeParse({ date, totalL: parsed === null ? Number.NaN : parsed, notes });
    if (!result.success) {
      const next: { totalL?: string; notes?: string } = {};
      for (const issue of result.error.issues) {
        const key = String(issue.path[0]) as 'totalL' | 'notes';
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    save.mutate(result.data);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-3xl border bg-card p-4 shadow-soft sm:p-6">
      <header>
        <h2 className="font-heading text-lg font-semibold text-forest-900">{t.farmTitle}</h2>
        <p className="text-sm text-muted-foreground">{t.farmDescription}</p>
      </header>

      <FormField label={t.farmTotalLabel} htmlFor="farm-total" error={errors.totalL} required>
        <Input
          id="farm-total"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,0"
          value={total}
          aria-invalid={!!errors.totalL || undefined}
          onChange={(e) => setTotal(e.target.value)}
          className="h-14 text-center text-2xl font-semibold md:text-2xl"
        />
      </FormField>
      <FormField label={t.farmNoteLabel} htmlFor="farm-notes" error={errors.notes}>
        <Input id="farm-notes" value={notes} placeholder={t.farmNotePlaceholder} onChange={(e) => setNotes(e.target.value)} />
      </FormField>

      <div className="space-y-1 rounded-2xl bg-forest-50 p-3 text-sm text-forest-900">
        <p className="font-medium">{t.farmPrecedence}</p>
        <p className="text-muted-foreground">{t.farmCowsSum(`${fmt(sheet.cowsSumL)} ${sq.milk.unit}`)}</p>
        {sheet.farmTotal && <p className="font-semibold">{t.farmExisting(`${fmt(sheet.farmTotal.totalL)} ${sq.milk.unit}`)}</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="lg" disabled={save.isPending || !dirty}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {t.farmSave}
        </Button>
        {sheet.farmTotal && (
          <Button type="button" variant="outline" size="lg" onClick={() => setConfirmDelete(true)}>
            {t.farmDelete}
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t.farmDeleteTitle}
        description={t.farmDeleteText}
        confirmLabel={t.farmDelete}
        loading={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </form>
  );
}
