import type { ReactNode } from 'react';
import {
  ArrowRightLeft,
  Baby,
  Camera,
  CircleDot,
  FileText,
  Heart,
  Pencil,
  Plus,
  Repeat,
  Scale,
  ShoppingCart,
  Stethoscope,
  Syringe,
  Tag,
  Wheat,
  type LucideIcon,
} from 'lucide-react';
import {
  CALVING_OUTCOME_LABELS,
  CATEGORY_LABELS,
  CHECK_RESULT_LABELS,
  DOC_TYPE_LABELS,
  INSEMINATION_TYPE_LABELS,
  STATUS_LABELS,
  formatDate,
  formatMoney,
  sq,
  type AnimalStatus,
  type CalvingOutcome,
  type CheckResult,
  type CowCategory,
  type DocType,
  type InseminationType,
  type CowEventDTO,
} from '@kopeja/shared';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useCowEvents } from '@/lib/queries';

const H = sq.cows.history;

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
        title: H.events.birth.title,
        detail: d.origin === 'BOUGHT' ? H.events.birth.bornElsewhere : H.events.birth.bornOnFarm,
        tone: 'bg-earth-100 text-earth-700',
      };
    case 'PURCHASE': {
      const seller = str(d.seller);
      const price = num(d.price);
      return {
        icon: ShoppingCart,
        title: H.events.purchase.title,
        detail:
          [seller && H.events.purchase.from(seller), price !== null && H.events.purchase.forPrice(formatMoney(price))]
            .filter(Boolean)
            .join(' ') || undefined,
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
    case 'STATUS_CHANGED': {
      const to = d.to as AnimalStatus;
      const price = num(d.price);
      const reason = str(d.reason);
      const parts: string[] = [];
      if (to === 'ACTIVE') parts.push(H.events.status.reactivated);
      else if (to === 'SOLD') parts.push(price !== null ? H.events.status.soldFor(formatMoney(price)) : H.events.status.sold);
      else if (to === 'DEAD') parts.push(H.events.status.dead);
      else if (to === 'SLAUGHTERED') parts.push(H.events.status.slaughtered);
      if (reason) parts.push(reason);
      return {
        icon: Tag,
        title: H.events.status.title(STATUS_LABELS[to] ?? to),
        detail: parts.join(' · '),
        tone: to === 'ACTIVE' ? 'bg-forest-100 text-forest-700' : 'bg-red-100 text-red-800',
      };
    }
    case 'LOCATION_CHANGED':
      return {
        icon: ArrowRightLeft,
        title: H.events.location.title,
        detail: `${str(d.from) ?? H.events.location.none} → ${str(d.to) ?? H.events.location.none}`,
        tone: 'bg-forest-100 text-forest-700',
      };
    case 'CATEGORY_CHANGED':
      return {
        icon: Repeat,
        title: H.events.category.title,
        detail: `${CATEGORY_LABELS[d.from as CowCategory] ?? H.unknownField} → ${CATEGORY_LABELS[d.to as CowCategory] ?? H.unknownField}`,
        tone: 'bg-forest-100 text-forest-700',
      };
    case 'PHOTO_ADDED': {
      const n = num(d.count) ?? 1;
      return { icon: Camera, title: n === 1 ? H.events.photo.one : H.events.photo.many(n), tone: 'bg-cream-200 text-earth-700' };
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
      const milk = str(d.withdrawalMilkUntil);
      const meat = str(d.withdrawalMeatUntil);
      return {
        icon: Stethoscope,
        title:
          e.type === 'VET_VISIT'
            ? H.events.vetVisit.title(str(d.diagnosis) ?? H.unknownField)
            : H.events.treatment.title(str(d.diagnosis) ?? H.unknownField),
        detail:
          [
            str(d.medicine),
            str(d.vetName),
            milk && H.events.withdrawal.milk(formatDate(milk)),
            meat && H.events.withdrawal.meat(formatDate(meat)),
          ]
            .filter(Boolean)
            .join(' · ') || undefined,
        tone: 'bg-red-50 text-red-700',
      };
    }
    case 'DOCUMENT':
      return {
        icon: FileText,
        title: H.events.document.title(str(d.title) ?? H.unknownField),
        detail: DOC_TYPE_LABELS[d.docType as DocType] ?? undefined,
        tone: 'bg-cream-200 text-earth-700',
      };
    case 'FEEDING_PLAN': {
      const end = str(d.endDate);
      return {
        icon: Wheat,
        title: H.events.feedingPlan.title(str(d.planName) ?? H.unknownField),
        detail: end ? H.events.feedingPlan.until(formatDate(end)) : H.events.feedingPlan.active,
        tone: 'bg-earth-100 text-earth-700',
      };
    }
    case 'WEIGHT': {
      const kg = num(d.weightKg);
      return {
        icon: Scale,
        title: H.events.weight.title(kg !== null ? kg.toLocaleString('de-DE', { maximumFractionDigits: 1 }) : H.unknownField),
        detail: d.estimated ? H.events.weight.estimated : undefined,
        tone: 'bg-cream-200 text-earth-700',
      };
    }
    case 'HEAT':
      return { icon: Heart, title: H.events.heat, detail: str(d.notes) ?? undefined, tone: 'bg-pink-100 text-pink-700' };
    case 'INSEMINATION':
      return {
        icon: Heart,
        title: H.events.insemination.title,
        detail:
          [INSEMINATION_TYPE_LABELS[d.inseminationType as InseminationType], str(d.bull) && H.events.insemination.bull(str(d.bull) as string)]
            .filter(Boolean)
            .join(' · ') || undefined,
        tone: 'bg-pink-100 text-pink-700',
      };
    case 'PREGNANCY_CHECK':
      return {
        icon: Heart,
        title: H.events.pregnancyCheck,
        detail: CHECK_RESULT_LABELS[d.checkResult as CheckResult],
        tone: d.checkResult === 'POSITIVE' ? 'bg-forest-100 text-forest-700' : 'bg-cream-200 text-earth-700',
      };
    case 'CALVING': {
      const calves = Array.isArray(d.calves) ? (d.calves as { sex: string; bornAlive: boolean }[]) : [];
      const list = calves
        .map((c) => `${c.sex === 'FEMALE' ? H.events.calving.female : H.events.calving.male}${c.bornAlive ? '' : H.events.calving.dead}`)
        .join(', ');
      return {
        icon: Baby,
        title: H.events.calving.title,
        detail:
          [CALVING_OUTCOME_LABELS[d.calvingOutcome as CalvingOutcome], list && H.events.calving.calves(calves.length, list)]
            .filter(Boolean)
            .join(' · ') || undefined,
        tone: 'bg-forest-100 text-forest-700',
      };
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
  if (isError) return <ErrorState message={H.loadError} onRetry={() => refetch()} />;
  if (!data.length) {
    return <EmptyState icon={CircleDot} title={H.emptyTitle} description={H.emptyDescription} />;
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
