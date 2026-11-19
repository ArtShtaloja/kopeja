import type { Prisma } from '@prisma/client';
import type { CowListQuery } from '@kopeja/shared';

/** The cow list filters (search, category, sex, breed, status, stall) as a Prisma where clause. */
export function buildCowWhere(
  userId: number,
  q: Pick<CowListQuery, 'q' | 'category' | 'sex' | 'breed' | 'locationId' | 'status'>,
): Prisma.CowWhereInput {
  const where: Prisma.CowWhereInput = { userId };
  if (q.q) where.OR = [{ earTag: { contains: q.q } }, { name: { contains: q.q } }];
  if (q.category) where.category = q.category;
  if (q.sex) where.sex = q.sex;
  if (q.breed) where.breed = q.breed;
  if (q.locationId) where.locationId = q.locationId;
  if (q.status === 'ACTIVE') where.status = 'ACTIVE';
  else if (q.status === 'ARCHIVE') where.status = { not: 'ACTIVE' };
  else if (q.status !== 'ALL') where.status = q.status;
  return where;
}
