import { Prisma } from '@prisma/client';
import {
  REMINDER_TYPES,
  addDays,
  diffDays,
  type AnimalRef,
  type ReminderDTO,
  type ReminderType,
} from '@kopeja/shared';
import { prisma } from '../db';
import { activeWithdrawals, animalRefs, dueVaccines } from './healthQueries';
import { dateIn, dateOut } from './serialize';

const PER_TYPE_LIMIT = 50;

export interface RemindersResult {
  reminders: ReminderDTO[];
  counts: Record<ReminderType, number>;
}

type Raw = Omit<ReminderDTO, 'animal'> & { cowId?: number; flockId?: number };

const subject = (r: { cowId?: number; flockId?: number }) => (r.cowId ? `c${r.cowId}` : `f${r.flockId}`);
export const reminderKey = (type: ReminderType, r: { cowId?: number; flockId?: number }, sourceId: number | string, due: string | null) =>
  `${type}:${subject(r)}:${sourceId}:${due ?? 'none'}`;

/**
 * Everything the "Sot" section of the dashboard shows. Reminders are calculated live from the data.
 * Inactive animals (sold, dead, slaughtered cows; archived flocks or flocks with no hens) are never
 * included. "Done" and "snoozed" marks come from reminder_states.
 */
export async function buildReminders(userId: number, today: string): Promise<RemindersResult> {
  const raw: Raw[] = [];
  const totals = Object.fromEntries(REMINDER_TYPES.map((t) => [t, 0])) as Record<ReminderType, number>;
  const push = (r: Raw) => {
    raw.push(r);
  };

  // --- vaccines: overdue and due within 7 days
  const due = await dueVaccines(userId, today, 7, 500);
  for (const v of due.items) {
    const overdue = v.daysUntil < 0;
    const type: ReminderType = overdue ? 'VACCINE_OVERDUE' : 'VACCINE_SOON';
    const ids = v.animal.kind === 'cow' ? { cowId: v.animal.id } : { flockId: v.animal.id };
    push({
      key: reminderKey(type, ids, v.recordId, v.nextDueDate),
      type,
      severity: overdue ? 'red' : 'amber',
      dueDate: v.nextDueDate,
      daysUntil: v.daysUntil,
      data: { vaccineName: v.vaccineName, recordId: v.recordId },
      ...ids,
    });
  }

  // --- breeding: calving soon / dry off / heat expected (active females only)
  const female = { userId, status: 'ACTIVE' as const, sex: 'FEMALE' as const };
  const [calving, dryOff, heat, noTag] = await Promise.all([
    prisma.cow.findMany({
      where: { ...female, breedingState: { in: ['PREGNANT', 'INSEMINATED'] }, expectedCalvingDate: { gte: dateIn(addDays(today, -14))!, lte: dateIn(addDays(today, 14))! } },
      select: { id: true, expectedCalvingDate: true, breedingState: true },
      orderBy: { expectedCalvingDate: 'asc' },
    }),
    prisma.cow.findMany({
      where: { ...female, breedingState: 'PREGNANT', dryOffDate: { gte: dateIn(addDays(today, -14))!, lte: dateIn(addDays(today, 7))! }, expectedCalvingDate: { gt: dateIn(today)! } },
      select: { id: true, dryOffDate: true },
      orderBy: { dryOffDate: 'asc' },
    }),
    prisma.cow.findMany({
      where: { ...female, breedingState: { in: ['NONE', 'NOT_PREGNANT', 'INSEMINATED'] }, nextHeatDate: { gte: dateIn(today)!, lte: dateIn(addDays(today, 3))! } },
      select: { id: true, nextHeatDate: true },
      orderBy: { nextHeatDate: 'asc' },
    }),
    prisma.cow.findMany({
      where: { userId, status: 'ACTIVE', earTagIsTemporary: true },
      select: { id: true, earTag: true },
      orderBy: { id: 'asc' },
    }),
  ]);
  for (const c of calving) {
    const d = dateOut(c.expectedCalvingDate)!;
    const days = diffDays(today, d);
    push({
      key: reminderKey('CALVING_SOON', { cowId: c.id }, 0, d),
      type: 'CALVING_SOON',
      severity: days <= 3 ? 'red' : 'amber',
      dueDate: d,
      daysUntil: days,
      data: { confirmed: c.breedingState === 'PREGNANT' ? 1 : 0 },
      cowId: c.id,
    });
  }
  for (const c of dryOff) {
    const d = dateOut(c.dryOffDate)!;
    push({ key: reminderKey('DRY_OFF', { cowId: c.id }, 0, d), type: 'DRY_OFF', severity: 'amber', dueDate: d, daysUntil: diffDays(today, d), data: {}, cowId: c.id });
  }
  for (const c of heat) {
    const d = dateOut(c.nextHeatDate)!;
    push({ key: reminderKey('HEAT_SOON', { cowId: c.id }, 0, d), type: 'HEAT_SOON', severity: 'info', dueDate: d, daysUntil: diffDays(today, d), data: {}, cowId: c.id });
  }
  // calves that still only have a temporary ear tag
  for (const c of noTag) {
    push({ key: reminderKey('NO_EAR_TAG', { cowId: c.id }, 0, null), type: 'NO_EAR_TAG', severity: 'amber', dueDate: null, daysUntil: null, data: { earTag: c.earTag }, cowId: c.id });
  }

  // --- animals under withdrawal
  const withdrawals = await activeWithdrawals(userId, today, 500);
  for (const w of withdrawals.items) {
    const ids = w.animal.kind === 'cow' ? { cowId: w.animal.id } : { flockId: w.animal.id };
    push({
      key: reminderKey('WITHDRAWAL', { ...ids }, `${w.recordId}${w.product[0]}`, w.until),
      type: 'WITHDRAWAL',
      severity: 'red',
      dueDate: w.until,
      daysUntil: diffDays(today, w.until),
      data: { product: w.product, until: w.until, recordId: w.recordId },
      ...ids,
    });
  }

  // --- hide what was marked done or snoozed
  const states = raw.length
    ? await prisma.reminderState.findMany({ where: { userId, sourceKey: { in: raw.map((r) => r.key) } } })
    : [];
  const hidden = new Set(
    states
      .filter((s) => s.status === 'DONE' || (s.snoozedUntil && dateOut(s.snoozedUntil)! > today))
      .map((s) => s.sourceKey),
  );
  const visible = raw.filter((r) => !hidden.has(r.key));
  for (const r of visible) totals[r.type] += 1;

  // --- cap per type and attach animal details
  const perType = new Map<ReminderType, number>();
  const kept = visible.filter((r) => {
    const n = (perType.get(r.type) ?? 0) + 1;
    perType.set(r.type, n);
    return n <= PER_TYPE_LIMIT;
  });
  const refs = await animalRefs(
    userId,
    kept.flatMap((r) => (r.cowId ? [r.cowId] : [])),
    kept.flatMap((r) => (r.flockId ? [r.flockId] : [])),
  );
  const SEVERITY = { red: 0, amber: 1, info: 2 } as const;
  const reminders = kept
    .map(({ cowId, flockId, ...rest }): ReminderDTO | null => {
      const animal: AnimalRef | undefined = cowId ? refs.cows.get(cowId) : flockId ? refs.flocks.get(flockId) : undefined;
      return animal ? { ...rest, animal } : null;
    })
    .filter((r): r is ReminderDTO => r !== null)
    .sort((a, b) => SEVERITY[a.severity] - SEVERITY[b.severity] || (a.daysUntil ?? 0) - (b.daysUntil ?? 0));

  // old marks are no longer needed
  void prisma.reminderState.deleteMany({ where: { userId, dueDate: { lt: dateIn(addDays(today, -60))! } } }).catch(() => {});
  return { reminders, counts: totals };
}

/** The due date is the last part of a reminder key ("none" for reminders without one). */
export function dueDateOfKey(key: string, today: string): string {
  const last = key.split(':').at(-1) ?? '';
  return /^\d{4}-\d{2}-\d{2}$/.test(last) ? last : today;
}

export type { Prisma };
