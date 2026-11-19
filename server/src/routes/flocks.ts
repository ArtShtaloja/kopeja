import { Router } from 'express';
import { Prisma } from '@prisma/client';
import {
  flockFormSchema,
  flockListQuerySchema,
  mortalitySchema,
  type FlockDTO,
  type MortalityDTO,
} from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, paged, paramId, uid } from '../lib/http';
import { dateIn, dateOut, textIn } from '../lib/serialize';
import { removeStored, storeImage, upload } from '../lib/files';

export const flocksRouter = Router();

const flockInclude = { location: { select: { name: true } } } satisfies Prisma.FlockInclude;
type FlockRow = Prisma.FlockGetPayload<{ include: typeof flockInclude }>;

function toDTO(f: FlockRow, mortalityTotal: number): FlockDTO {
  return {
    id: f.id,
    name: f.name,
    breed: f.breed,
    purpose: f.purpose,
    acquiredDate: dateOut(f.acquiredDate),
    startingCount: f.startingCount,
    currentCount: f.currentCount,
    locationId: f.locationId,
    locationName: f.location?.name ?? null,
    hasPhoto: !!f.photoPath,
    notes: f.notes,
    status: f.status,
    mortalityTotal,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  };
}

async function mortalityTotals(userId: number, flockIds: number[]): Promise<Map<number, number>> {
  if (!flockIds.length) return new Map();
  const rows = await prisma.flockMortality.groupBy({
    by: ['flockId'],
    where: { userId, flockId: { in: flockIds } },
    _sum: { count: true },
  });
  return new Map(rows.map((r) => [r.flockId, r._sum.count ?? 0]));
}

async function loadFlock(userId: number, id: number): Promise<FlockDTO> {
  const flock = await prisma.flock.findFirst({ where: { id, userId }, include: flockInclude });
  if (!flock) throw new AppError(404, 'Tufa nuk u gjet.');
  const totals = await mortalityTotals(userId, [id]);
  return toDTO(flock, totals.get(id) ?? 0);
}

async function validateLocation(userId: number, locationId: number | null) {
  if (!locationId) return;
  const loc = await prisma.location.findFirst({ where: { id: locationId, userId }, select: { id: true } });
  if (!loc) throw new AppError(400, 'Vendndodhja nuk u gjet.', { locationId: 'Zgjidhni një vendndodhje të vlefshme' });
}

// ---------------------------------------------------------------- list

flocksRouter.get('/', async (req, res) => {
  const userId = uid(req);
  const q = flockListQuerySchema.parse(req.query);

  const where: Prisma.FlockWhereInput = { userId };
  if (q.q) where.name = { contains: q.q };
  if (q.breed) where.breed = q.breed;
  if (q.purpose) where.purpose = q.purpose;
  if (q.locationId) where.locationId = q.locationId;
  if (q.status !== 'ALL') where.status = q.status;

  const [total, rows] = await prisma.$transaction([
    prisma.flock.count({ where }),
    prisma.flock.findMany({
      where,
      include: flockInclude,
      orderBy: [{ [q.sort]: q.order }, { id: 'asc' }],
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
  ]);
  const totals = await mortalityTotals(
    userId,
    rows.map((r) => r.id),
  );
  res.json(
    paged(
      rows.map((r) => toDTO(r, totals.get(r.id) ?? 0)),
      total,
      q.page,
      q.pageSize,
    ),
  );
});

// ---------------------------------------------------------------- create / read / update

function buildData(input: ReturnType<typeof flockFormSchema.parse>) {
  return {
    name: input.name,
    breed: textIn(input.breed),
    purpose: input.purpose,
    acquiredDate: dateIn(input.acquiredDate),
    startingCount: input.startingCount,
    locationId: input.locationId,
    notes: textIn(input.notes),
  };
}

flocksRouter.post('/', async (req, res) => {
  const userId = uid(req);
  const input = flockFormSchema.parse(req.body);
  await validateLocation(userId, input.locationId);
  const flock = await prisma.flock.create({
    // A new flock always starts with every bird alive.
    data: { ...buildData(input), currentCount: input.startingCount, userId },
  });
  res.status(201).json(await loadFlock(userId, flock.id));
});

flocksRouter.get('/:id', async (req, res) => {
  res.json(await loadFlock(uid(req), paramId(req)));
});

flocksRouter.put('/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = flockFormSchema.parse(req.body);
  const existing = await prisma.flock.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) throw new AppError(404, 'Tufa nuk u gjet.');
  await validateLocation(userId, input.locationId);
  await prisma.flock.update({ where: { id }, data: { ...buildData(input), currentCount: input.currentCount } });
  res.json(await loadFlock(userId, id));
});

/** Flocks are never deleted: they are archived and can be restored. */
flocksRouter.post('/:id/archive', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const r = await prisma.flock.updateMany({ where: { id, userId }, data: { status: 'ARCHIVED' } });
  if (!r.count) throw new AppError(404, 'Tufa nuk u gjet.');
  res.json(await loadFlock(userId, id));
});

flocksRouter.post('/:id/restore', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const r = await prisma.flock.updateMany({ where: { id, userId }, data: { status: 'ACTIVE' } });
  if (!r.count) throw new AppError(404, 'Tufa nuk u gjet.');
  res.json(await loadFlock(userId, id));
});

// ---------------------------------------------------------------- mortality log

flocksRouter.get('/:id/mortality', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  await loadFlock(userId, id);
  const rows = await prisma.flockMortality.findMany({
    where: { flockId: id, userId },
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
  });
  const items: MortalityDTO[] = rows.map((r) => ({
    id: r.id,
    date: dateOut(r.date)!,
    count: r.count,
    cause: r.cause,
  }));
  res.json(items);
});

flocksRouter.post('/:id/mortality', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = mortalitySchema.parse(req.body);

  await prisma.$transaction(async (tx) => {
    // Atomic guard: only decrement while enough birds are left.
    const updated = await tx.flock.updateMany({
      where: { id, userId, currentCount: { gte: input.count } },
      data: { currentCount: { decrement: input.count } },
    });
    if (updated.count === 0) {
      const flock = await tx.flock.findFirst({ where: { id, userId }, select: { currentCount: true } });
      if (!flock) throw new AppError(404, 'Tufa nuk u gjet.');
      throw new AppError(
        400,
        `Numri i pulave të ngordhura është më i madh se numri aktual në tufë (${flock.currentCount}).`,
        { count: `Në tufë ka vetëm ${flock.currentCount} pula` },
      );
    }
    await tx.flockMortality.create({
      data: { userId, flockId: id, date: dateIn(input.date)!, count: input.count, cause: textIn(input.cause) },
    });
  });
  res.status(201).json(await loadFlock(userId, id));
});

flocksRouter.delete('/:id/mortality/:entryId', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const entryId = paramId(req, 'entryId');
  await prisma.$transaction(async (tx) => {
    const entry = await tx.flockMortality.findFirst({ where: { id: entryId, flockId: id, userId } });
    if (!entry) throw new AppError(404, 'Regjistrimi nuk u gjet.');
    await tx.flockMortality.delete({ where: { id: entryId } });
    await tx.flock.update({ where: { id }, data: { currentCount: { increment: entry.count } } });
  });
  res.json(await loadFlock(userId, id));
});

// ---------------------------------------------------------------- photo

flocksRouter.post('/:id/photo', upload.single('photo'), async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  if (!req.file) throw new AppError(400, 'Zgjidhni një foto.');
  const flock = await prisma.flock.findFirst({ where: { id, userId } });
  if (!flock) throw new AppError(404, 'Tufa nuk u gjet.');
  const stored = await storeImage(userId, 'flocks', req.file.buffer);
  await prisma.flock.update({ where: { id }, data: { photoPath: stored.path, thumbPath: stored.thumbPath } });
  await removeStored(flock.photoPath, flock.thumbPath);
  res.json(await loadFlock(userId, id));
});

flocksRouter.delete('/:id/photo', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const flock = await prisma.flock.findFirst({ where: { id, userId } });
  if (!flock) throw new AppError(404, 'Tufa nuk u gjet.');
  await prisma.flock.update({ where: { id }, data: { photoPath: null, thumbPath: null } });
  await removeStored(flock.photoPath, flock.thumbPath);
  res.json(await loadFlock(userId, id));
});
