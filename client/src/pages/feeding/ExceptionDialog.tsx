import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { feedingExceptionSchema, sq, todayIso } from '@kopeja/shared';
import { DateInput } from '@/components/shared/DateInput';
import { FormField } from '@/components/shared/FormField';
import { SegmentedChoice } from '@/components/shared/SegmentedChoice';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { useFeedTypes } from '@/lib/queries';
import { DecimalInput } from './DecimalInput';
import { useInvalidateFeeding } from './feedingUtils';

const t = sq.feeding.exception;
const NONE = '__none__';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: 'cow' | 'flock';
  id: number;
}

/** "More / less than planned" or just a note for one day. */
export function ExceptionDialog({ open, onOpenChange, kind, id }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <ExceptionForm kind={kind} id={id} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ExceptionForm({ kind, id, onClose }: { kind: 'cow' | 'flock'; id: number; onClose: () => void }) {
  const invalidate = useInvalidateFeeding();
  const feedTypes = useFeedTypes();
  const [logDate, setLogDate] = useState(todayIso());
  const [feedTypeId, setFeedTypeId] = useState<number | null>(null);
  const [direction, setDirection] = useState<'MORE' | 'LESS'>('MORE');
  const [amount, setAmount] = useState<number>(Number.NaN);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: (body: unknown) => api.post('/feeding/logs', body),
    onSuccess: () => {
      toast.success(t.saved);
      invalidate();
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const hasAmount = Number.isFinite(amount) && amount !== 0;
    const body = {
      cowId: kind === 'cow' ? id : null,
      flockId: kind === 'flock' ? id : null,
      logDate,
      feedTypeId,
      // Signed amount: + more than planned, - less than planned
      deltaAmount: hasAmount ? (direction === 'LESS' ? -Math.abs(amount) : Math.abs(amount)) : null,
      notes,
    };
    const parsed = feedingExceptionSchema.safeParse(body);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '_');
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    save.mutate(parsed.data);
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t.title}</DialogTitle>
        <DialogDescription>{t.description}</DialogDescription>
      </DialogHeader>
      <form noValidate onSubmit={submit} className="space-y-5">
        <FormField label={t.date} htmlFor="exc-date" required error={errors.logDate}>
          <DateInput id="exc-date" value={logDate} onChange={setLogDate} max={todayIso()} invalid={!!errors.logDate} />
        </FormField>

        <FormField label={t.feed} htmlFor="exc-feed" error={errors.feedTypeId}>
          <Select value={feedTypeId ? String(feedTypeId) : NONE} onValueChange={(v) => setFeedTypeId(v === NONE ? null : Number(v))}>
            <SelectTrigger id="exc-feed" className="w-full" aria-invalid={!!errors.feedTypeId}>
              <SelectValue placeholder={t.selectFeed} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>{t.noFeed}</SelectItem>
              {(feedTypes.data ?? []).map((f) => (
                <SelectItem key={f.id} value={String(f.id)}>
                  {f.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t.direction}>
            <SegmentedChoice
              aria-label={t.direction}
              value={direction}
              onChange={setDirection}
              options={[
                { value: 'MORE', label: t.more },
                { value: 'LESS', label: t.less },
              ]}
            />
          </FormField>
          <FormField label={t.amount} htmlFor="exc-amount" error={errors.deltaAmount}>
            <DecimalInput id="exc-amount" value={amount} onChange={setAmount} suffix="kg" placeholder="2" invalid={!!errors.deltaAmount} />
          </FormField>
        </div>

        <FormField label={t.notes} htmlFor="exc-notes" error={errors.notes} hint={t.hint}>
          <Textarea id="exc-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t.notesPlaceholder} aria-invalid={!!errors.notes} />
        </FormField>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
            {sq.feeding.common.cancel}
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {t.submit}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
