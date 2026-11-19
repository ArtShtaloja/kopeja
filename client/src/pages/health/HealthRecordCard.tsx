import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bird, FileText, Layers, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate, formatMoney, isWithdrawalActive, sq, todayIso, type HealthRecordDTO } from '@kopeja/shared';
import { DocumentViewer } from '@/components/documents/DocumentViewer';
import { documentThumbUrl, isPdf } from '@/components/documents/documentUtils';
import { CowIcon } from '@/components/icons';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { KIND_META, animalHref, dueState, invalidateHealth, recordTitle, recordWithdrawals } from './healthUtils';

const t = sq.health;

interface Props {
  record: HealthRecordDTO;
  /** Show which cow/flock the record belongs to (the Shëndeti page). */
  showAnimal?: boolean;
  /**
   * True when this is the newest dose of its vaccine for the animal: only then is the next-due date
   * coloured as overdue / soon (older doses are replaced by newer ones).
   */
  latest?: boolean;
  onEdit: (record: HealthRecordDTO) => void;
}

function Pill({ children, tone }: { children: ReactNode; tone: 'red' | 'amber' | 'grey' | 'green' }) {
  const tones = {
    red: 'border-red-300 bg-red-100 text-red-800',
    amber: 'border-amber-300 bg-amber-100 text-amber-900',
    grey: 'border-border bg-muted text-muted-foreground',
    green: 'border-forest-200 bg-forest-50 text-forest-800',
  } as const;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function HealthRecordCard({ record, showAnimal = false, latest, onEdit }: Props) {
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const today = todayIso();
  const meta = KIND_META[record.kind];
  const Icon = meta.icon;
  const title = recordTitle(record) || t.card.untitled;
  const isVaccine = record.kind === 'VACCINATION';

  const remove = useMutation({
    mutationFn: () => api.delete(`/health/${record.id}`),
    onSuccess: () => {
      void invalidateHealth(qc);
      toast.success(t.card.deleted);
      setConfirming(false);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const facts: { label: string; value: string }[] = [];
  const addFact = (label: string, value: string | null | undefined) => value && facts.push({ label, value });
  if (isVaccine) {
    addFact(t.card.dose, record.dose);
    addFact(t.card.batch, record.batchNumber);
  } else {
    addFact(t.card.treatment, record.treatment);
    addFact(t.card.medicine, record.medicine);
    addFact(t.card.dose, record.dose);
    addFact(t.card.duration, record.duration);
  }
  addFact(t.card.vet, record.vetName);
  addFact(t.card.cost, record.cost !== null ? formatMoney(record.cost) : null);

  // Next-due pill (vaccines only)
  let duePill: ReactNode = null;
  if (isVaccine && record.nextDueDate) {
    const date = formatDate(record.nextDueDate);
    if (latest) {
      const { state, days } = dueState(record.nextDueDate, today);
      duePill =
        state === 'overdue' ? (
          <Pill tone="red">{t.card.overdue(-days)} · {date}</Pill>
        ) : state === 'soon' ? (
          <Pill tone="amber">{days === 0 ? t.card.dueToday : t.card.dueIn(days)} · {date}</Pill>
        ) : (
          <Pill tone="green">{t.card.nextDue(date)}</Pill>
        );
    } else {
      duePill = <Pill tone="grey">{t.card.nextDue(date)}</Pill>;
    }
  }

  const withdrawals = recordWithdrawals(record);
  const animal = record.animal;

  return (
    <article className="rounded-3xl border bg-card p-4 shadow-soft">
      <div className="flex items-start gap-3">
        <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${meta.bubble}`}>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-heading text-lg leading-snug font-semibold text-forest-900">{title}</h3>
          <p className="text-sm text-muted-foreground">
            <time dateTime={record.recordDate}>{formatDate(record.recordDate)}</time> · {t.kind[record.kind]}
          </p>
          {showAnimal && (
            <Link
              to={animalHref(animal)}
              className="mt-1 inline-flex max-w-full items-center gap-1.5 text-sm font-semibold text-forest-700 underline-offset-4 hover:underline"
            >
              {animal.kind === 'cow' ? <CowIcon className="size-4 shrink-0" /> : <Bird className="size-4 shrink-0" />}
              <span className="truncate">{animal.label}</span>
            </Link>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          <Button variant="ghost" size="icon" aria-label={t.card.edit} onClick={() => onEdit(record)}>
            <Pencil />
          </Button>
          <Button variant="ghost" size="icon" aria-label={t.card.delete} onClick={() => setConfirming(true)} className="text-destructive hover:text-destructive">
            <Trash2 />
          </Button>
        </div>
      </div>

      {(duePill || withdrawals.length > 0 || record.bulkGroupId) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {duePill}
          {withdrawals.map((w) =>
            isWithdrawalActive(w.until, today) ? (
              <Pill key={w.product} tone="red">
                {t.withdrawalSentence[w.product](formatDate(w.until))}
              </Pill>
            ) : (
              <Pill key={w.product} tone="grey">
                {t.withdrawalEnded[w.product](formatDate(w.until))}
              </Pill>
            ),
          )}
          {record.bulkGroupId && (
            <Pill tone="grey">
              <Layers className="size-3" /> {t.card.bulk}
            </Pill>
          )}
        </div>
      )}

      {facts.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
          {facts.map((f) => (
            <div key={f.label} className="min-w-0">
              <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{f.label}</dt>
              <dd className="text-sm font-medium break-words">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {record.notes && <p className="mt-3 text-sm whitespace-pre-wrap text-foreground/80">{record.notes}</p>}

      {record.documents.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label={t.card.documents}>
          {record.documents.map((d, i) => (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => setViewer(i)}
                aria-label={`${t.card.openDocument}: ${d.title}`}
                title={d.title}
                className="relative grid size-14 place-items-center overflow-hidden rounded-xl border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {isPdf(d.mime) || !d.hasThumb ? (
                  <span className="grid size-full place-items-center bg-red-50 text-red-700">
                    <FileText className="size-6" />
                  </span>
                ) : (
                  <img src={documentThumbUrl(d.id)} alt="" loading="lazy" className="size-full object-cover" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <DocumentViewer documents={record.documents} index={viewer} onIndexChange={setViewer} />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t.card.deleteTitle}
        description={t.card.deleteDescription(title)}
        loading={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </article>
  );
}
