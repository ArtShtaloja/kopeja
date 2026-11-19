import { sq, type ReminderDTO, type ReminderType } from '@kopeja/shared';

const t = sq.reminders;

/** Order of the groups in the "Sot" section. */
export const GROUP_ORDER: ReminderType[] = [
  'VACCINE_OVERDUE',
  'VACCINE_SOON',
  'CALVING_SOON',
  'DRY_OFF',
  'HEAT_SOON',
  'WITHDRAWAL',
  'NO_EAR_TAG',
];

export const SEVERITY_STYLES = {
  red: { bar: 'bg-red-500', badge: 'bg-red-100 text-red-800', row: 'border-red-200 bg-red-50/40', dot: 'bg-red-500' },
  amber: { bar: 'bg-amber-500', badge: 'bg-amber-100 text-amber-900', row: 'border-amber-200 bg-amber-50/40', dot: 'bg-amber-500' },
  info: { bar: 'bg-forest-500', badge: 'bg-forest-100 text-forest-800', row: 'border-forest-100 bg-forest-50/40', dot: 'bg-forest-500' },
} as const;

const SEVERITY_RANK = { red: 0, amber: 1, info: 2 } as const;

/** The most urgent severity in a list. */
export function worstSeverity(list: ReminderDTO[]): ReminderDTO['severity'] {
  return list.reduce<ReminderDTO['severity']>((w, r) => (SEVERITY_RANK[r.severity] < SEVERITY_RANK[w] ? r.severity : w), 'info');
}

/** Where "Hap" goes: the profile tab that is relevant for the reminder. */
export function openTarget(r: ReminderDTO): { to: string; label: string } {
  const base = r.animal.kind === 'cow' ? `/lopet/${r.animal.id}` : `/pulat/${r.animal.id}`;
  switch (r.type) {
    case 'VACCINE_OVERDUE':
    case 'VACCINE_SOON':
    case 'WITHDRAWAL':
      return { to: `${base}?tab=shendeti`, label: t.actions.open };
    case 'CALVING_SOON':
    case 'DRY_OFF':
    case 'HEAT_SOON':
      return { to: `${base}?tab=riprodhimi`, label: t.actions.open };
    case 'NO_EAR_TAG':
      return { to: `${base}/ndrysho`, label: t.actions.writeEarTag };
    default:
      return { to: base, label: t.actions.open };
  }
}

const str = (v: string | number | null | undefined) => (v === null || v === undefined ? '' : String(v));

/** The sentence shown for a reminder. */
export function reminderText(r: ReminderDTO): string {
  const days = r.daysUntil ?? 0;
  switch (r.type) {
    case 'VACCINE_OVERDUE':
      return t.text.vaccineOverdue(str(r.data.vaccineName) || t.text.unknown, Math.abs(days), r.dueDate ?? '');
    case 'VACCINE_SOON':
      return t.text.vaccineSoon(str(r.data.vaccineName) || t.text.unknown, r.dueDate ?? '', days);
    case 'CALVING_SOON':
      return t.text.calving(r.dueDate ?? '', days, r.data.confirmed !== 0);
    case 'DRY_OFF':
      return t.text.dryOff(r.dueDate ?? '', days);
    case 'HEAT_SOON':
      return t.text.heat(r.dueDate ?? '', days);
    case 'WITHDRAWAL':
      return t.text.withdrawal(r.data.product as 'MILK' | 'EGGS' | 'MEAT', str(r.data.until) || (r.dueDate ?? ''));
    case 'NO_EAR_TAG':
      return t.text.noEarTag(str(r.data.earTag));
    default:
      return t.text.unknown;
  }
}
