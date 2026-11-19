import { Prisma } from '@prisma/client';
import { addDays, todayIso, type FeedingPlanDTO } from '@kopeja/shared';
import { prisma } from '../db';

type Db = Prisma.TransactionClient | typeof prisma;

export const planInclude = {
  items: { include: { feedType: true }, orderBy: { id: 'asc' } },
  _count: { select: { assignments: { where: { endDate: null } } } },
} satisfies Prisma.FeedingPlanInclude;
export type PlanRow = Prisma.FeedingPlanGetPayload<{ include: typeof planInclude }>;

export function toPlanDTO(p: PlanRow): FeedingPlanDTO {
  const items = p.items.map((i) => ({
    feedTypeId: i.feedTypeId,
    feedTypeName: i.feedType.name,
    dailyAmount: Number(i.dailyAmount),
    pricePerKg: i.feedType.pricePerKg === null ? null : Number(i.feedType.pricePerKg),
  }));
  const allPriced = items.length > 0 && items.every((i) => i.pricePerKg !== null);
  return {
    id: p.id,
    name: p.name,
    species: p.species,
    notes: p.notes,
    archived: !!p.archivedAt,
    items,
    assignedCount: p._count.assignments,
    dailyCostPerAnimal: allPriced ? round(items.reduce((s, i) => s + i.dailyAmount * i.pricePerKg!, 0)) : null,
  };
}

export const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/**
 * Ends the active feeding plan of animals (an animal has at most one active plan; the ended rows are
 * the plan history). Called when a cow leaves "active", a flock is archived or has no hens left.
 * The end date never lies before the start date.
 */
export async function endAssignments(
  db: Db,
  userId: number,
  target: { cowIds?: number[]; flockIds?: number[] },
  endDateIso: string = todayIso(),
): Promise<number> {
  let ended = 0;
  const cowIds = target.cowIds ?? [];
  const flockIds = target.flockIds ?? [];
  if (cowIds.length) {
    ended += await db.$executeRaw`UPDATE feeding_assignments SET end_date = GREATEST(start_date, ${endDateIso})
      WHERE user_id = ${userId} AND end_date IS NULL AND cow_id IN (${Prisma.join(cowIds)})`;
  }
  if (flockIds.length) {
    ended += await db.$executeRaw`UPDATE feeding_assignments SET end_date = GREATEST(start_date, ${endDateIso})
      WHERE user_id = ${userId} AND end_date IS NULL AND flock_id IN (${Prisma.join(flockIds)})`;
  }
  return ended;
}

/** Start a plan for animals: ends their current plan the day before (or replaces it when started the same day). */
export async function assignPlan(
  tx: Prisma.TransactionClient,
  userId: number,
  planId: number,
  target: { cowIds?: number[]; flockIds?: number[] },
  startIso: string,
): Promise<{ assigned: number; unchanged: number }> {
  const startDate = new Date(`${startIso}T00:00:00.000Z`);
  const dayBefore = new Date(`${addDays(startIso, -1)}T00:00:00.000Z`);
  const cowIds = target.cowIds ?? [];
  const flockIds = target.flockIds ?? [];

  const active = await tx.feedingAssignment.findMany({
    where: {
      userId,
      endDate: null,
      OR: [...(cowIds.length ? [{ cowId: { in: cowIds } }] : []), ...(flockIds.length ? [{ flockId: { in: flockIds } }] : [])],
    },
  });
  const unchangedCows = new Set(active.filter((a) => a.planId === planId && a.cowId).map((a) => a.cowId!));
  const unchangedFlocks = new Set(active.filter((a) => a.planId === planId && a.flockId).map((a) => a.flockId!));
  const toChange = active.filter((a) => a.planId !== planId);
  const replaceSameDay = toChange.filter((a) => a.startDate >= startDate).map((a) => a.id);
  const endBefore = toChange.filter((a) => a.startDate < startDate).map((a) => a.id);
  if (replaceSameDay.length) await tx.feedingAssignment.deleteMany({ where: { id: { in: replaceSameDay }, userId } });
  if (endBefore.length) await tx.feedingAssignment.updateMany({ where: { id: { in: endBefore }, userId }, data: { endDate: dayBefore } });

  const newCows = cowIds.filter((id) => !unchangedCows.has(id));
  const newFlocks = flockIds.filter((id) => !unchangedFlocks.has(id));
  await tx.feedingAssignment.createMany({
    data: [
      ...newCows.map((cowId) => ({ userId, planId, cowId, startDate })),
      ...newFlocks.map((flockId) => ({ userId, planId, flockId, startDate })),
    ],
  });
  return { assigned: newCows.length + newFlocks.length, unchanged: unchangedCows.size + unchangedFlocks.size };
}
