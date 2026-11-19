import {
  CATEGORY_LABELS,
  FLOCK_STATUS_LABELS,
  STATUS_LABELS,
  type AnimalStatus,
  type CowCategory,
  type FlockStatus,
} from '@kopeja/shared';
import { Badge } from '@/components/ui/badge';

const STATUS_STYLES: Record<AnimalStatus, string> = {
  ACTIVE: 'border-transparent bg-forest-100 text-forest-800',
  SOLD: 'border-transparent bg-earth-100 text-earth-700',
  DEAD: 'border-transparent bg-stone-200 text-stone-700',
  SLAUGHTERED: 'border-transparent bg-red-100 text-red-800',
};

export function StatusBadge({ status }: { status: AnimalStatus }) {
  return <Badge className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}`}>{STATUS_LABELS[status]}</Badge>;
}

export function FlockStatusBadge({ status }: { status: FlockStatus }) {
  const style = status === 'ACTIVE' ? STATUS_STYLES.ACTIVE : STATUS_STYLES.DEAD;
  return <Badge className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>{FLOCK_STATUS_LABELS[status]}</Badge>;
}

const CATEGORY_STYLES: Record<CowCategory, string> = {
  COW: 'border-forest-200 bg-forest-50 text-forest-800',
  HEIFER: 'border-cream-400 bg-cream-200 text-earth-700',
  CALF: 'border-earth-200 bg-earth-100 text-earth-700',
  BULL: 'border-earth-300 bg-earth-200 text-earth-800',
};

export function CategoryBadge({ category }: { category: CowCategory }) {
  return (
    <Badge variant="outline" className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CATEGORY_STYLES[category]}`}>
      {CATEGORY_LABELS[category]}
    </Badge>
  );
}
