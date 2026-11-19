import { TriangleAlert } from 'lucide-react';
import { formatDate, type BreedingDisplayStatus, type CowBadgeData } from '@kopeja/shared';

interface Props {
  data: CowBadgeData;
  /** Short wording for table rows and phone cards; the full wording is used on the profile. */
  compact?: boolean;
  className?: string;
}

const BASE = 'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5';

const BREEDING_BADGES: Partial<Record<BreedingDisplayStatus, { label: string; style: string }>> = {
  PREGNANT: { label: 'E mbarsur', style: 'border-sky-200 bg-sky-100 text-sky-900' },
  INSEMINATED: { label: 'E inseminuar', style: 'border-sky-200 bg-sky-50 text-sky-800' },
  IN_HEAT: { label: 'Në ngrohje', style: 'border-pink-200 bg-pink-100 text-pink-900' },
  DRY: { label: 'E thatë', style: 'border-stone-300 bg-stone-200 text-stone-800' },
  // NOT_PREGNANT is deliberately not shown as a badge.
};

/**
 * Small status pills shown next to a cow: placeholder ear tag, withdrawal periods (karenca),
 * breeding state and overdue vaccines. Renders nothing when there is nothing to show.
 */
export function CowBadges({ data, compact = false, className = '' }: Props) {
  const badges: { key: string; label: string; style: string; alert?: boolean }[] = [];

  if (data.earTagIsTemporary) {
    badges.push({ key: 'temp', label: 'Pa vathë', style: 'border-amber-300 bg-amber-100 text-amber-900' });
  }
  if (data.withdrawalMilkUntil) {
    badges.push({
      key: 'milk',
      label: compact
        ? `Karencë qumështi deri më ${formatDate(data.withdrawalMilkUntil)}`
        : `Mos e shit qumështin deri më ${formatDate(data.withdrawalMilkUntil)}`,
      style: 'border-red-300 bg-red-100 text-red-800',
      alert: true,
    });
  }
  if (data.withdrawalMeatUntil) {
    badges.push({
      key: 'meat',
      label: compact
        ? `Karencë mishi deri më ${formatDate(data.withdrawalMeatUntil)}`
        : `Mos e shit mishin deri më ${formatDate(data.withdrawalMeatUntil)}`,
      style: 'border-red-300 bg-red-100 text-red-800',
      alert: true,
    });
  }
  if (data.vaccineOverdue) {
    badges.push({ key: 'vaccine', label: 'Vaksinë e vonuar', style: 'border-red-300 bg-red-100 text-red-800', alert: true });
  }
  const breeding = data.breedingStatus ? BREEDING_BADGES[data.breedingStatus] : undefined;
  if (breeding) badges.push({ key: 'breeding', ...breeding });

  if (badges.length === 0) return null;
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label="Shenja të lopës">
      {badges.map((b) => (
        <li key={b.key} className={`${BASE} ${b.style}`}>
          {b.alert && <TriangleAlert className="size-3 shrink-0" aria-hidden="true" />}
          {b.label}
        </li>
      ))}
    </ul>
  );
}
