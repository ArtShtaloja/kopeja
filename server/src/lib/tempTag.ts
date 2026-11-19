import { Prisma } from '@prisma/client';
import { TEMP_TAG_PREFIX } from '@kopeja/shared';
import { prisma } from '../db';

type Db = Prisma.TransactionClient | typeof prisma;

/**
 * Next free placeholder ear tag for a user: PËRK-0001, PËRK-0002, ...
 * Calves often get their real tag days after birth; until then this keeps the tag unique.
 */
export async function nextTempTags(db: Db, userId: number, count = 1): Promise<string[]> {
  const rows = await db.cow.findMany({
    where: { userId, earTag: { startsWith: TEMP_TAG_PREFIX } },
    select: { earTag: true },
  });
  let max = 0;
  for (const r of rows) {
    const n = Number(r.earTag.slice(TEMP_TAG_PREFIX.length));
    if (Number.isInteger(n) && n > max) max = n;
  }
  return Array.from({ length: count }, (_, i) => `${TEMP_TAG_PREFIX}${String(max + i + 1).padStart(4, '0')}`);
}
