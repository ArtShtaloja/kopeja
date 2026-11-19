import { Prisma } from '@prisma/client';
import { addDays, diffDays, type AnimalRef, type DueVaccineDTO, type WithdrawalDTO, type WithdrawalProduct } from '@kopeja/shared';
import { prisma } from '../db';
import { dateOut } from './serialize';
import { sq } from '@kopeja/shared';

/**
 * Active animals only: cows that are not sold/dead/slaughtered, flocks that are not archived and
 * still have hens. Inactive animals never show up in reminders, overdue lists or withdrawal lists.
 */
export const ACTIVE_ANIMAL_SQL = Prisma.sql`(
  (h.cow_id IS NOT NULL AND c.status = 'ACTIVE') OR
  (h.flock_id IS NOT NULL AND f.status = 'ACTIVE' AND f.current_count > 0)
)`;

/** "The latest dose of this vaccine for this animal": no later record with the same vaccine_key. */
const LATEST_OF_KIND_SQL = Prisma.sql`NOT EXISTS (
  SELECT 1 FROM health_records h2
  WHERE h2.user_id = h.user_id AND h2.kind = 'VACCINATION' AND h2.vaccine_key = h.vaccine_key
    AND ((h.cow_id IS NOT NULL AND h2.cow_id = h.cow_id) OR (h.flock_id IS NOT NULL AND h2.flock_id = h.flock_id))
    AND (h2.record_date > h.record_date OR (h2.record_date = h.record_date AND h2.id > h.id))
)`;

interface DueRow {
  record_id: number;
  cow_id: number | null;
  flock_id: number | null;
  vaccine_name: string | null;
  next_due_date: Date;
}

export async function animalRefs(
  userId: number,
  cowIds: number[],
  flockIds: number[],
): Promise<{ cows: Map<number, AnimalRef>; flocks: Map<number, AnimalRef> }> {
  const [cows, flocks] = await Promise.all([
    cowIds.length
      ? prisma.cow.findMany({
          where: { userId, id: { in: cowIds } },
          select: {
            id: true,
            earTag: true,
            name: true,
            status: true,
            photos: { select: { id: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: 1 },
          },
        })
      : [],
    flockIds.length
      ? prisma.flock.findMany({
          where: { userId, id: { in: flockIds } },
          select: { id: true, name: true, status: true, currentCount: true, photoPath: true },
        })
      : [],
  ]);
  return {
    cows: new Map(
      cows.map((c) => [
        c.id,
        {
          kind: 'cow' as const,
          id: c.id,
          label: c.name ? `${c.name} · ${c.earTag}` : c.earTag,
          photoId: c.photos[0]?.id ?? null,
          active: c.status === 'ACTIVE',
        },
      ]),
    ),
    flocks: new Map(
      flocks.map((f) => [
        f.id,
        {
          kind: 'flock' as const,
          id: f.id,
          label: f.name,
          photoId: f.photoPath ? f.id : null,
          active: f.status === 'ACTIVE' && f.currentCount > 0,
        },
      ]),
    ),
  };
}

/** Vaccines whose latest dose has a next-due date on or before today + `withinDays` (overdue ones included). */
export async function dueVaccines(
  userId: number,
  today: string,
  withinDays: number,
  limit = 300,
): Promise<{ items: DueVaccineDTO[]; total: number }> {
  const until = addDays(today, withinDays);
  const rows = await prisma.$queryRaw<DueRow[]>(Prisma.sql`
    SELECT h.id AS record_id, h.cow_id, h.flock_id, h.vaccine_name, h.next_due_date
    FROM health_records h
    LEFT JOIN cows c ON c.id = h.cow_id
    LEFT JOIN flocks f ON f.id = h.flock_id
    WHERE h.user_id = ${userId} AND h.kind = 'VACCINATION'
      AND h.next_due_date IS NOT NULL AND h.next_due_date <= ${until}
      AND ${ACTIVE_ANIMAL_SQL}
      AND ${LATEST_OF_KIND_SQL}
    ORDER BY h.next_due_date ASC, h.id ASC
  `);
  const page = rows.slice(0, limit);
  const refs = await animalRefs(
    userId,
    page.flatMap((r) => (r.cow_id ? [r.cow_id] : [])),
    page.flatMap((r) => (r.flock_id ? [r.flock_id] : [])),
  );
  const items: DueVaccineDTO[] = [];
  for (const r of page) {
    const animal = r.cow_id ? refs.cows.get(r.cow_id) : r.flock_id ? refs.flocks.get(r.flock_id) : undefined;
    if (!animal) continue;
    const due = dateOut(r.next_due_date)!;
    items.push({
      recordId: r.record_id,
      animal,
      vaccineName: r.vaccine_name ?? sq.common.defaults.vaccine,
      nextDueDate: due,
      daysUntil: diffDays(today, due),
    });
  }
  return { items, total: rows.length };
}

interface WithdrawalRow {
  record_id: number;
  cow_id: number | null;
  flock_id: number | null;
  milk_until: Date | null;
  eggs_until: Date | null;
  meat_until: Date | null;
}

/** One entry per animal and product, with the latest end date, for animals still under withdrawal. */
export async function activeWithdrawals(userId: number, today: string, limit = 300): Promise<{ items: WithdrawalDTO[]; total: number }> {
  const rows = await prisma.$queryRaw<WithdrawalRow[]>(Prisma.sql`
    SELECT h.id AS record_id, h.cow_id, h.flock_id,
           h.withdrawal_milk_until AS milk_until,
           h.withdrawal_eggs_until AS eggs_until,
           h.withdrawal_meat_until AS meat_until
    FROM health_records h
    LEFT JOIN cows c ON c.id = h.cow_id
    LEFT JOIN flocks f ON f.id = h.flock_id
    WHERE h.user_id = ${userId}
      AND (h.withdrawal_milk_until >= ${today} OR h.withdrawal_eggs_until >= ${today} OR h.withdrawal_meat_until >= ${today})
      AND ${ACTIVE_ANIMAL_SQL}
  `);

  const best = new Map<string, { recordId: number; cowId: number | null; flockId: number | null; product: WithdrawalProduct; until: string }>();
  const consider = (r: WithdrawalRow, product: WithdrawalProduct, until: Date | null) => {
    const iso = dateOut(until);
    if (!iso || iso < today) return;
    const key = `${product}:${r.cow_id ?? 'f' + r.flock_id}`;
    const cur = best.get(key);
    if (!cur || iso > cur.until) best.set(key, { recordId: r.record_id, cowId: r.cow_id, flockId: r.flock_id, product, until: iso });
  };
  for (const r of rows) {
    consider(r, 'MILK', r.milk_until);
    consider(r, 'EGGS', r.eggs_until);
    consider(r, 'MEAT', r.meat_until);
  }
  const all = [...best.values()].sort((a, b) => a.until.localeCompare(b.until));
  const page = all.slice(0, limit);
  const refs = await animalRefs(
    userId,
    page.flatMap((r) => (r.cowId ? [r.cowId] : [])),
    page.flatMap((r) => (r.flockId ? [r.flockId] : [])),
  );
  const items: WithdrawalDTO[] = [];
  for (const r of page) {
    const animal = r.cowId ? refs.cows.get(r.cowId) : r.flockId ? refs.flocks.get(r.flockId) : undefined;
    if (animal) items.push({ recordId: r.recordId, animal, product: r.product, until: r.until });
  }
  return { items, total: all.length };
}

export interface CowHealthBadges {
  withdrawalMilkUntil: string | null;
  withdrawalMeatUntil: string | null;
  vaccineOverdue: boolean;
}

/** Withdrawal + overdue-vaccine badges for a page of cows (one grouped query each, not one per cow). */
export async function cowHealthBadges(userId: number, cowIds: number[], today: string): Promise<Map<number, CowHealthBadges>> {
  const out = new Map<number, CowHealthBadges>();
  if (!cowIds.length) return out;
  const todayDate = new Date(`${today}T00:00:00.000Z`);

  const [withdrawals, overdue] = await Promise.all([
    prisma.healthRecord.groupBy({
      by: ['cowId'],
      where: {
        userId,
        cowId: { in: cowIds },
        OR: [{ withdrawalMilkUntil: { gte: todayDate } }, { withdrawalMeatUntil: { gte: todayDate } }],
      },
      _max: { withdrawalMilkUntil: true, withdrawalMeatUntil: true },
    }),
    prisma.$queryRaw<{ cow_id: number }[]>(Prisma.sql`
      SELECT DISTINCT h.cow_id
      FROM health_records h
      WHERE h.user_id = ${userId} AND h.kind = 'VACCINATION' AND h.cow_id IN (${Prisma.join(cowIds)})
        AND h.next_due_date IS NOT NULL AND h.next_due_date < ${today}
        AND ${LATEST_OF_KIND_SQL}
    `),
  ]);

  for (const id of cowIds) out.set(id, { withdrawalMilkUntil: null, withdrawalMeatUntil: null, vaccineOverdue: false });
  for (const w of withdrawals) {
    if (w.cowId === null) continue;
    const milk = dateOut(w._max.withdrawalMilkUntil);
    const meat = dateOut(w._max.withdrawalMeatUntil);
    const b = out.get(w.cowId)!;
    b.withdrawalMilkUntil = milk && milk >= today ? milk : null;
    b.withdrawalMeatUntil = meat && meat >= today ? meat : null;
  }
  for (const o of overdue) out.get(o.cow_id)!.vaccineOverdue = true;
  return out;
}

export interface FlockHealthBadges {
  withdrawalEggsUntil: string | null;
  withdrawalMeatUntil: string | null;
}

export async function flockHealthBadges(userId: number, flockIds: number[], today: string): Promise<Map<number, FlockHealthBadges>> {
  const out = new Map<number, FlockHealthBadges>();
  if (!flockIds.length) return out;
  const todayDate = new Date(`${today}T00:00:00.000Z`);
  const rows = await prisma.healthRecord.groupBy({
    by: ['flockId'],
    where: {
      userId,
      flockId: { in: flockIds },
      OR: [{ withdrawalEggsUntil: { gte: todayDate } }, { withdrawalMeatUntil: { gte: todayDate } }],
    },
    _max: { withdrawalEggsUntil: true, withdrawalMeatUntil: true },
  });
  for (const id of flockIds) out.set(id, { withdrawalEggsUntil: null, withdrawalMeatUntil: null });
  for (const r of rows) {
    if (r.flockId === null) continue;
    const eggs = dateOut(r._max.withdrawalEggsUntil);
    const meat = dateOut(r._max.withdrawalMeatUntil);
    const b = out.get(r.flockId)!;
    b.withdrawalEggsUntil = eggs && eggs >= today ? eggs : null;
    b.withdrawalMeatUntil = meat && meat >= today ? meat : null;
  }
  return out;
}
