import { Router } from 'express';
import type { SearchResultDTO } from '@kopeja/shared';
import { prisma } from '../db';
import { uid } from '../lib/http';

export const searchRouter = Router();

/** Header search: any cow by ear tag or name, any flock by name (active ones first). */
searchRouter.get('/', async (req, res) => {
  const userId = uid(req);
  const q = String(req.query.q ?? '').trim().slice(0, 60);
  if (!q) return res.json({ cows: [], flocks: [] } satisfies SearchResultDTO);

  const [cows, flocks] = await Promise.all([
    prisma.cow.findMany({
      where: { userId, OR: [{ earTag: { contains: q } }, { name: { contains: q } }] },
      orderBy: [{ status: 'asc' }, { earTag: 'asc' }],
      take: 8,
      select: {
        id: true,
        earTag: true,
        earTagIsTemporary: true,
        name: true,
        category: true,
        status: true,
        photos: { select: { id: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: 1 },
      },
    }),
    prisma.flock.findMany({
      where: { userId, name: { contains: q } },
      orderBy: [{ status: 'asc' }, { name: 'asc' }],
      take: 5,
      select: { id: true, name: true, currentCount: true, status: true, photoPath: true },
    }),
  ]);
  const body: SearchResultDTO = {
    cows: cows.map((c) => ({
      id: c.id,
      earTag: c.earTag,
      earTagIsTemporary: c.earTagIsTemporary,
      name: c.name,
      category: c.category,
      status: c.status,
      photoId: c.photos[0]?.id ?? null,
    })),
    flocks: flocks.map((f) => ({ id: f.id, name: f.name, currentCount: f.currentCount, status: f.status, photoId: f.photoPath ? f.id : null })),
  };
  res.json(body);
});
