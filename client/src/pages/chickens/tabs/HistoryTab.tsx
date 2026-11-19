import type { ReactNode } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowRightLeft,
  Bird,
  Camera,
  CircleDot,
  Pencil,
  Plus,
  Skull,
  type LucideIcon,
} from 'lucide-react';
import { formatDate, formatNumber, type FlockDTO, type FlockEventDTO } from '@kopeja/shared';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useFlockEvents } from '@/lib/queries';
import { birdCount } from '../flockUtils';

const FIELD_LABELS: Record<string, string> = {
  name: 'emri',
  breed: 'raca',
  purpose: 'qëllimi',
  acquiredDate: 'data e marrjes',
  startingCount: 'numri fillestar',
  locationId: 'vendndodhja',
  notes: 'shënimet',
};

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
        title: 'Tufa u mor',
        detail: n !== null ? `U blenë ${birdCount(n)}` : undefined,
        tone: 'bg-earth-100 text-earth-700',
      };
    }
    case 'REGISTERED':
      return { icon: Plus, title: 'U shtua në sistem', tone: 'bg-forest-100 text-forest-700' };
    case 'UPDATED': {
      const fields = Array.isArray(d.fields) ? (d.fields as string[]) : [];
      const labels = [...new Set(fields.map((f) => FIELD_LABELS[f] ?? f))];
      return {
        icon: Pencil,
        title: 'U ndryshuan të dhënat',
        detail: labels.length ? `U ndryshuan: ${labels.join(', ')}.` : undefined,
        tone: 'bg-cream-200 text-earth-700',
      };
    }
    case 'COUNT_CHANGED': {
      const from = num(d.from);
      const to = num(d.to);
      return {
        icon: ArrowRightLeft,
        title: 'Ndryshim i numrit të pulave',
        detail:
          from !== null && to !== null
            ? `Numri i pulave u ndryshua nga ${formatNumber(from)} në ${formatNumber(to)}`
            : undefined,
        tone: 'bg-forest-100 text-forest-700',
      };
    }
    case 'ARCHIVED':
      return { icon: Archive, title: 'Tufa u arkivua', tone: 'bg-stone-200 text-stone-700' };
    case 'RESTORED':
      return { icon: ArchiveRestore, title: 'Tufa u riaktivizua', tone: 'bg-forest-100 text-forest-700' };
    case 'PHOTO_CHANGED':
      return {
        icon: Camera,
        title: d.removed === true ? 'Fotoja u hoq' : 'U ndryshua fotoja',
        tone: 'bg-cream-200 text-earth-700',
      };
    case 'MORTALITY': {
      const n = num(d.count) ?? 0;
      return {
        icon: Skull,
        title: n === 1 ? 'Ngordhi 1 pulë' : `Ngordhën ${formatNumber(n)} pula`,
        detail: str(d.cause) ?? undefined,
        tone: 'bg-red-100 text-red-800',
      };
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
      <div className="space-y-3" aria-busy="true" aria-label="Duke ngarkuar">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
    );
  }
  if (isError) return <ErrorState message="Historia nuk u ngarkua." onRetry={() => void refetch()} />;
  if (!data.length) {
    return (
      <EmptyState
        icon={CircleDot}
        title="Ende nuk ka ngjarje"
        description="Çdo gjë që ndodh me këtë tufë do të shfaqet këtu."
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
