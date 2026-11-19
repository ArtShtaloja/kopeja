import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Baby, CircleCheck, Info, Loader2, Skull } from 'lucide-react';
import { toast } from 'sonner';
import {
  SEX_LABELS,
  createCalfProfilesSchema,
  formatDate,
  sq,
  type BreedingEventDTO,
  type CowBreedingDTO,
} from '@kopeja/shared';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { applyBreedingResult } from './breedingUtils';

const t = sq.breeding.calfDialog;

interface CreatedCalf {
  calfId: number;
  cowId: number;
  earTag: string;
  temporary: boolean;
}

export interface CalfProfilesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The mother. */
  cowId: number;
  calving: BreedingEventDTO;
}

export function CalfProfilesDialog(props: CalfProfilesDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>{t.description(formatDate(props.calving.eventDate))}</DialogDescription>
        </DialogHeader>
        {/* Fresh state every time the dialog opens */}
        <CalfForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function CalfForm({ onOpenChange, cowId, calving }: CalfProfilesDialogProps) {
  const qc = useQueryClient();
  const [rows, setRows] = useState<Record<number, { earTag: string; name: string }>>({});
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedCalf[] | null>(null);

  const pending = calving.calves.filter((c) => c.bornAlive && !c.cow);
  const setRow = (id: number, patch: Partial<{ earTag: string; name: string }>) =>
    setRows((r) => ({ ...r, [id]: { ...(r[id] ?? { earTag: '', name: '' }), ...patch } }));

  const create = useMutation({
    mutationFn: (calves: { calfId: number; earTag: string; name: string }[]) =>
      api.post<{ created: CreatedCalf[]; breeding: CowBreedingDTO }>(`/breeding/events/${calving.id}/calf-profiles`, { calves }),
    onSuccess: (res) => {
      applyBreedingResult(qc, cowId, res.breeding);
      setCreated(res.created);
      toast.success(t.createdTitle);
    },
    onError: (err) => setError(errorMessage(err)),
  });

  function submit() {
    setError(null);
    const calves = pending.map((c) => ({
      calfId: c.id,
      earTag: (rows[c.id]?.earTag ?? '').trim(),
      name: (rows[c.id]?.name ?? '').trim(),
    }));
    const parsed = createCalfProfilesSchema.safeParse({ calves });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? '');
    const tags = calves.map((c) => c.earTag).filter(Boolean);
    if (new Set(tags).size !== tags.length) return setError(t.duplicateTags);
    create.mutate(calves);
  }

  // ---------------------------------------------------------------- result view
  if (created) {
    return (
      <>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-3">
          <p className="flex items-center gap-2 font-semibold text-forest-800">
            <CircleCheck className="size-5" /> {t.createdTitle}
          </p>
          <ul className="space-y-2">
            {created.map((c, i) => (
              <li key={c.calfId} className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3">
                <Baby className="size-5 text-earth-600" />
                <span className="text-sm text-muted-foreground">{t.calfN(i + 1)}</span>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-sm font-bold ${
                    c.temporary ? 'bg-stone-100 text-stone-600 italic' : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {c.earTag}
                </span>
                {c.temporary && (
                  <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                    {t.createdTemp}
                  </span>
                )}
                <Button asChild variant="outline" size="sm" className="ml-auto">
                  <Link to={`/lopet/${c.cowId}`} onClick={() => onOpenChange(false)}>
                    {t.openProfile}
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
          {created.some((c) => c.temporary) && (
            <p className="flex items-start gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">
              <Info className="mt-0.5 size-4 shrink-0" />
              {t.createdTempHint}
            </p>
          )}
        </div>
        <DialogFooter className="border-t px-6 py-4">
          <Button type="button" size="lg" onClick={() => onOpenChange(false)}>
            {t.close}
          </Button>
        </DialogFooter>
      </>
    );
  }

  // ---------------------------------------------------------------- form view
  return (
    <>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-3">
        <div className="rounded-2xl bg-forest-50 p-3.5 text-sm text-forest-900">
          <p className="font-semibold">{t.autoTitle}</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5 text-forest-800">
            {t.auto.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>

        {pending.length === 0 && <p className="text-sm text-muted-foreground">{t.nothingToCreate}</p>}

        {calving.calves.map((c, i) => {
          if (!c.bornAlive) {
            return (
              <div key={c.id} className="flex items-center gap-2 rounded-2xl border border-dashed bg-muted/40 p-3.5 text-sm text-muted-foreground">
                <Skull className="size-4" />
                <span className="font-semibold">{t.calfN(i + 1)} · {SEX_LABELS[c.sex]}</span>
                <span>{t.stillbornNote}</span>
              </div>
            );
          }
          if (c.cow) {
            return (
              <div key={c.id} className="flex items-center gap-2 rounded-2xl border bg-card p-3.5 text-sm">
                <CircleCheck className="size-4 text-forest-700" />
                <span className="font-semibold">{t.calfN(i + 1)} · {SEX_LABELS[c.sex]}</span>
                <Link to={`/lopet/${c.cow.id}`} className="ml-auto font-mono font-semibold text-forest-700 hover:underline" onClick={() => onOpenChange(false)}>
                  {c.cow.earTag}
                </Link>
              </div>
            );
          }
          const row = rows[c.id] ?? { earTag: '', name: '' };
          return (
            <div key={c.id} className="space-y-3 rounded-2xl border bg-card p-4">
              <p className="flex items-center gap-2 font-semibold text-forest-900">
                <Baby className="size-4 text-earth-600" /> {t.calfN(i + 1)} · {SEX_LABELS[c.sex]}
              </p>
              <FormField label={t.earTag} htmlFor={`calf-tag-${c.id}`} hint={t.earTagHint}>
                <Input
                  id={`calf-tag-${c.id}`}
                  autoCapitalize="characters"
                  autoComplete="off"
                  maxLength={40}
                  placeholder={t.earTagPlaceholder}
                  value={row.earTag}
                  onChange={(e) => setRow(c.id, { earTag: e.target.value })}
                />
              </FormField>
              <FormField label={t.name} htmlFor={`calf-name-${c.id}`}>
                <Input
                  id={`calf-name-${c.id}`}
                  autoComplete="off"
                  maxLength={80}
                  placeholder={t.namePlaceholder}
                  value={row.name}
                  onChange={(e) => setRow(c.id, { name: e.target.value })}
                />
              </FormField>
            </div>
          );
        })}

        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
      <DialogFooter className="gap-2 border-t px-6 py-4 sm:gap-2">
        <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)} disabled={create.isPending}>
          {t.cancel}
        </Button>
        <Button type="button" size="lg" onClick={submit} disabled={create.isPending || pending.length === 0}>
          {create.isPending && <Loader2 className="animate-spin" />}
          {create.isPending ? t.creating : t.create}
        </Button>
      </DialogFooter>
    </>
  );
}
