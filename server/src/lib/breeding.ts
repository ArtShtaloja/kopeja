import type { Prisma } from '@prisma/client';
import {
  breedingDisplayStatus,
  computeBreeding,
  diffDays,
  todayIso,
  type BreedingCache,
  type BreedingStatusDTO,
} from '@kopeja/shared';
import { prisma } from '../db';
import { dateIn, dateOut } from './serialize';

type Db = Prisma.TransactionClient | typeof prisma;

/**
 * Recalculates the cached breeding columns of a cow from ALL her breeding events.
 * Called after every event is created, edited or deleted, so the cache can never drift.
 */
export async function recomputeBreeding(db: Db, userId: number, cowId: number): Promise<BreedingCache> {
  const events = await db.breedingEvent.findMany({
    where: { userId, cowId },
    select: { id: true, kind: true, eventDate: true, checkResult: true },
    orderBy: [{ eventDate: 'asc' }, { id: 'asc' }],
  });
  const cache = computeBreeding(
    events.map((e) => ({ id: e.id, kind: e.kind, eventDate: dateOut(e.eventDate)!, checkResult: e.checkResult })),
  );
  await db.cow.update({
    where: { id: cowId },
    data: {
      breedingState: cache.state,
      lastHeatDate: dateIn(cache.lastHeatDate),
      expectedCalvingDate: dateIn(cache.expectedCalvingDate),
      dryOffDate: dateIn(cache.dryOffDate),
      nextHeatDate: dateIn(cache.nextHeatDate),
    },
  });
  return cache;
}

export interface CowBreedingColumns {
  breedingState: 'NONE' | 'NOT_PREGNANT' | 'INSEMINATED' | 'PREGNANT';
  lastHeatDate: Date | null;
  expectedCalvingDate: Date | null;
  dryOffDate: Date | null;
  nextHeatDate: Date | null;
}

export function cacheFromCow(c: CowBreedingColumns): BreedingCache {
  return {
    state: c.breedingState,
    lastHeatDate: dateOut(c.lastHeatDate),
    expectedCalvingDate: dateOut(c.expectedCalvingDate),
    dryOffDate: dateOut(c.dryOffDate),
    nextHeatDate: dateOut(c.nextHeatDate),
  };
}

export function toBreedingStatusDTO(cache: BreedingCache, today: string = todayIso()): BreedingStatusDTO {
  return {
    state: cache.state,
    displayStatus: breedingDisplayStatus(cache, today),
    lastHeatDate: cache.lastHeatDate,
    expectedCalvingDate: cache.expectedCalvingDate,
    dryOffDate: cache.dryOffDate,
    nextHeatDate: cache.nextHeatDate,
    daysToCalving: cache.expectedCalvingDate ? diffDays(today, cache.expectedCalvingDate) : null,
  };
}
