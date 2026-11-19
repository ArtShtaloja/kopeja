import type { ReactNode } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowRightLeft,
  Bird,
  Camera,
  CircleDot,
  FileText,
  Pencil,
  Plus,
  Skull,
  Stethoscope,
  Syringe,
  Wheat,
  type LucideIcon,
} from 'lucide-react';
import { DOC_TYPE_LABELS, formatDate, formatNumber, sq, type DocType, type FlockDTO, type FlockEventDTO } from '@kopeja/shared';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useFlockEvents } from '@/lib/queries';
import { birdCount } from '../flockUtils';

const H = sq.flocks.history;

const str = (v: unknown) => (typeof v === 'string' && v ? v : null);
const num = (v: unknown) => (typeof v === 'number' ? v : null);

interface Rendered {
  icon: LucideIcon;
  title: string;
  detail?: ReactNode;
  tone: string;
}

function render(e: FlockEventDTO): Rendered {
  const d = e.data ?? {};
  switch (e.type) {
    case 'ACQUIRED': {
      const n = num(d.count);
      return {
        icon: Bird,
        title: H.events.acquired.title,
        detail: n !== null ? H.events.acquired.bought(birdCount(n)) : undefined,
        tone: 'bg-earth-100 text-earth-700',
      };
    }
    case 'REGISTERED':
      return { icon: Plus, title: H.events.registered, tone: 'bg-forest-100 text-forest-700' };
    case 'UPDATED': {
      const fields = Array.isArray(d.fields) ? (d.fields as string[]) : [];
      const labels = [...new Set(fields.map((f) => H.fields[f] ?? f))];
      return {
        icon: Pencil,
        title: H.events.updated.title,
        detail: labels.length ? H.events.updated.detail(labels.join(', ')) : undefined,
        tone: 'bg-cream-200 text-earth-700',
      };
    }
    case 'COUNT_CHANGED': {
      const from = num(d.from);
      const to = num(d.to);
      return {
        icon: ArrowRightLeft,
        title: H.events.countChanged.title,
        detail:
          from !== null && to !== null
            ? H.events.countChanged.detail(formatNumber(from), formatNumber(to))
            : undefined,
        tone: 'bg-forest-100 text-forest-700',
      };
    }
    case 'ARCHIVED':
      return { icon: Archive, title: H.events.archived, tone: 'bg-stone-200 text-stone-700' };
    case 'RESTORED':
      return { icon: ArchiveRestore, title: H.events.restored, tone: 'bg-forest-100 text-forest-700' };
    case 'PHOTO_CHANGED':
      return {
        icon: Camera,
        title: d.removed === true ? H.events.photo.removed : H.events.photo.changed,
        tone: 'bg-cream-200 text-earth-700',
      };
    case 'MORTALITY': {
      const n = num(d.count) ?? 0;
      return {
        icon: Skull,
        title: n === 1 ? H.events.mortality.one : H.events.mortality.many(formatNumber(n)),
        detail: str(d.cause) ?? undefined,
        tone: 'bg-red-100 text-red-800',
      };
    }
    case 'VACCINATION': {
      const due = str(d.nextDueDate);
      return {
        icon: Syringe,
        title: H.events.vaccination.title(str(d.vaccineName) ?? H.unknownField),
        detail:
          [str(d.dose) && H.events.vaccination.dose(str(d.dose) as string), str(d.vetName), due && H.events.vaccination.nextDue(formatDate(due))]
            .filter(Boolean)
            .join(' · ') || undefined,
        tone: 'bg-forest-100 text-forest-700',
      };
    }
    case 'TREATMENT':
    case 'VET_VISIT': {
      const eggs = str(d.withdrawalEggsUntil);
      const meat = str(d.withdrawalMeatUntil);
      return {
        icon: Stethoscope,
        title:
          e.type === 'VET_VISIT'
            ? H.events.vetVisit.title(str(d.diagnosis) ?? H.unknownField)
            : H.events.treatment.title(str(d.diagnosis) ?? H.unknownField),
        detail:
          [str(d.medicine), str(d.vetName), eggs && H.events.withdrawal.eggs(formatDate(eggs)), meat && H.events.withdrawal.meat(formatDate(meat))]
            .filter(Boolean)
            .join(' · ') || undefined,
        tone: 'bg-red-50 text-red-700',
      };
    }
    case 'DOCUMENT':
      return { icon: FileText, title: H.events.document.title(str(d.title) ?? H.unknownField), detail: DOC_TYPE_LABELS[d.docType as DocType] ?? undefined, tone: 'bg-cream-200 text-earth-700' };
    case 'FEEDING_PLAN': {
      const end = str(d.endDate);
      return { icon: Wheat, title: H.events.feedingPlan.title(str(d.planName) ?? H.unknownField), detail: end ? H.events.feedingPlan.until(formatDate(end)) : H.events.feedingPlan.active, tone: 'bg-earth-100 text-earth-700' };
    }
    default:
      // Later phases add more event types; unknown ones still show up instead of breaking the page.
      return { icon: CircleDot, title: e.type, tone: 'bg-muted text-muted-foreground' };
  }
}

export function HistoryTab({ flock }: { flock: FlockDTO }) {
  const { data, isPending, isError, refetch } = useFlockEvents(flock.id);

  if (isPending) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label={H.loading}>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
    );
  }
  if (isError) return <ErrorState message={H.loadError} onRetry={() => void refetch()} />;
  if (!data.length) {
    return (
      <EmptyState
        icon={CircleDot}
        title={H.emptyTitle}
        description={H.emptyDescription}
      />
    );
  }

  return (
    <ol className="relative space-y-4 border-l-2 border-forest-100 pl-6 sm:pl-8">
      {data.map((e) => {
        const r = render(e);
        const Icon = r.icon;
        return (
          <li key={e.id} className="relative">
            <span
              className={`absolute top-3 -left-[2.35rem] grid size-8 place-items-center rounded-full ring-4 ring-background sm:-left-[2.85rem] ${r.tone}`}
            >
              <Icon className="size-4" />
            </span>
            <div className="rounded-2xl border bg-card p-4 shadow-soft">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="font-semibold text-forest-900">{r.title}</p>
                <time dateTime={e.eventDate} className="text-sm font-medium text-muted-foreground">
                  {formatDate(e.eventDate)}
                </time>
              </div>
              {r.detail && <p className="mt-1 text-sm text-muted-foreground">{r.detail}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
