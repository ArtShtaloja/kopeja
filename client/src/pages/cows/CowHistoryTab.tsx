import type { ReactNode } from 'react';
import {
  ArrowRightLeft,
  Baby,
  Camera,
  CircleDot,
  Pencil,
  Plus,
  Repeat,
  ShoppingCart,
  Tag,
  type LucideIcon,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  formatDate,
  formatMoney,
  type AnimalStatus,
  type CowCategory,
  type CowEventDTO,
} from '@kopeja/shared';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useCowEvents } from '@/lib/queries';

const FIELD_LABELS: Record<string, string> = {
  earTag: 'numri i vathës',
  name: 'emri',
  sex: 'gjinia',
  breed: 'raca',
  dateOfBirth: 'data e lindjes',
  colorMarkings: 'ngjyra dhe shenjat',
  purpose: 'qëllimi',
  origin: 'origjina',
  purchaseDate: 'data e blerjes',
  seller: 'shitësi',
  purchasePrice: 'çmimi i blerjes',
  motherId: 'nëna',
  motherEarTag: 'nëna',
  fatherId: 'babai',
  fatherEarTag: 'babai',
  registrationNumber: 'numri i regjistrimit',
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

function render(e: CowEventDTO): Rendered {
  const d = e.data;
  switch (e.type) {
    case 'BIRTH':
      return {
        icon: Baby,
        title: 'Lindja',
        detail: d.origin === 'BOUGHT' ? 'Lindur jashtë fermës' : 'Lindur në fermë',
        tone: 'bg-earth-100 text-earth-700',
      };
    case 'PURCHASE': {
      const seller = str(d.seller);
      const price = num(d.price);
      return {
        icon: ShoppingCart,
        title: 'Blerja',
        detail: [seller && `Nga ${seller}`, price !== null && `për ${formatMoney(price)}`].filter(Boolean).join(' ') || undefined,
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
    case 'STATUS_CHANGED': {
      const to = d.to as AnimalStatus;
      const price = num(d.price);
      const reason = str(d.reason);
      const parts: string[] = [];
      if (to === 'ACTIVE') parts.push('U riaktivizua');
      else if (to === 'SOLD') parts.push(price !== null ? `E shitur për ${formatMoney(price)}` : 'E shitur');
      else if (to === 'DEAD') parts.push('Ngordhi');
      else if (to === 'SLAUGHTERED') parts.push('U ther');
      if (reason) parts.push(reason);
      return {
        icon: Tag,
        title: `Statusi: ${STATUS_LABELS[to] ?? to}`,
        detail: parts.join(' · '),
        tone: to === 'ACTIVE' ? 'bg-forest-100 text-forest-700' : 'bg-red-100 text-red-800',
      };
    }
    case 'LOCATION_CHANGED':
      return {
        icon: ArrowRightLeft,
        title: 'Ndryshim vendndodhjeje',
        detail: `${str(d.from) ?? 'Pa vendndodhje'} → ${str(d.to) ?? 'Pa vendndodhje'}`,
        tone: 'bg-forest-100 text-forest-700',
      };
    case 'CATEGORY_CHANGED':
      return {
        icon: Repeat,
        title: 'Ndryshim kategorie',
        detail: `${CATEGORY_LABELS[d.from as CowCategory] ?? '—'} → ${CATEGORY_LABELS[d.to as CowCategory] ?? '—'}`,
        tone: 'bg-forest-100 text-forest-700',
      };
    case 'PHOTO_ADDED': {
      const n = num(d.count) ?? 1;
      return { icon: Camera, title: n === 1 ? 'U shtua një foto' : `U shtuan ${n} foto`, tone: 'bg-cream-200 text-earth-700' };
    }
    default:
      return { icon: CircleDot, title: e.type, tone: 'bg-muted text-muted-foreground' };
  }
}

export function CowHistoryTab({ cowId }: { cowId: number }) {
  const { data, isPending, isError, refetch } = useCowEvents(cowId);

  if (isPending) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
    );
  }
  if (isError) return <ErrorState message="Historia nuk u ngarkua." onRetry={() => refetch()} />;
  if (!data.length) {
    return <EmptyState icon={CircleDot} title="Ende nuk ka ngjarje" description="Çdo gjë që ndodh me këtë lopë do të shfaqet këtu." />;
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
