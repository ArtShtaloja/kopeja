import type { MilkFarmDay } from '@kopeja/shared';
import { prisma } from '../db';
import { dateIn, dateOut } from './serialize';

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Milk per day for the whole farm between two dates (inclusive). A total typed for the whole farm
 * takes precedence over the sum of the single cows for that day.
 */
export async function farmDaily(userId: number, from: string, to: string): Promise<MilkFarmDay[]> {
  const [sums, manual] = await Promise.all([
    prisma.milkEntry.groupBy({
      by: ['entryDate'],
      where: { userId, entryDate: { gte: dateIn(from)!, lte: dateIn(to)! } },
      _sum: { totalL: true },
      _count: { _all: true },
    }),
    prisma.milkFarmTotal.findMany({ where: { userId, entryDate: { gte: dateIn(from)!, lte: dateIn(to)! } } }),
  ]);
  const days = new Map<string, MilkFarmDay>();
  for (const s of sums) {
    days.set(dateOut(s.entryDate)!, { date: dateOut(s.entryDate)!, totalL: r1(Number(s._sum.totalL ?? 0)), source: 'COWS', cowsRecorded: s._count._all });
  }
  // A total typed for the whole farm takes precedence over the sum of single cows for that day.
  for (const m of manual) {
    const d = dateOut(m.entryDate)!;
    days.set(d, { date: d, totalL: r1(Number(m.totalL)), source: 'MANUAL', cowsRecorded: days.get(d)?.cowsRecorded ?? 0 });
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

