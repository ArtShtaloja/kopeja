import { Router } from 'express';
import {
  CATEGORY_LABELS,
  COW_CATEGORIES,
  FLOCK_PURPOSE_LABELS,
  type CowCategory,
  type DashboardDTO,
  type RecentAnimal,
} from '@kopeja/shared';
import { prisma } from '../db';
import { uid } from '../lib/http';

export const dashboardRouter = Router();

dashboardRouter.get('/', async (req, res) => {
  const userId = uid(req);
  const [byCategory, chickens, flockCount, recentCows, recentFlocks] = await Promise.all([
    prisma.cow.groupBy({ by: ['category'], where: { userId, status: 'ACTIVE' }, _count: { _all: true } }),
    prisma.flock.aggregate({ where: { userId, status: 'ACTIVE' }, _sum: { currentCount: true } }),
    prisma.flock.count({ where: { userId, status: 'ACTIVE' } }),
    prisma.cow.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: {
        id: true,
        earTag: true,
        name: true,
        category: true,
        breed: true,
        createdAt: true,
        photos: { select: { id: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: 1 },
      },
    }),
    prisma.flock.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: { id: true, name: true, purpose: true, currentCount: true, photoPath: true, createdAt: true },
    }),
  ]);

  const cowsByCategory = Object.fromEntries(COW_CATEGORIES.map((c) => [c, 0])) as Record<CowCategory, number>;
  for (const row of byCategory) cowsByCategory[row.category] = row._count._all;

  const recent: RecentAnimal[] = [
    ...recentCows.map((c) => ({
      kind: 'cow' as const,
      id: c.id,
      title: c.name ? `${c.name} · ${c.earTag}` : c.earTag,
      subtitle: [CATEGORY_LABELS[c.category], c.breed].filter(Boolean).join(' · '),
      photoId: c.photos[0]?.id ?? null,
      createdAt: c.createdAt.toISOString(),
    })),
    ...recentFlocks.map((f) => ({
      kind: 'flock' as const,
      id: f.id,
      title: f.name,
      subtitle: `${f.currentCount} pula · ${FLOCK_PURPOSE_LABELS[f.purpose]}`,
      photoId: f.photoPath ? f.id : null,
      createdAt: f.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  const body: DashboardDTO = {
    cowsByCategory,
    totalActiveCows: Object.values(cowsByCategory).reduce((a, b) => a + b, 0),
    totalChickens: chickens._sum.currentCount ?? 0,
    flockCount,
    recentAnimals: recent,
  };
  res.json(body);
});
