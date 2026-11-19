import { Router } from 'express';
import { Prisma } from '@prisma/client';
import {
  flockFormSchema,
  flockListQuerySchema,
  mortalitySchema,
  todayIso,
  type FlockDTO,
  type FlockEventDTO,
  type MortalityDTO,
} from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, paged, paramId, uid } from '../lib/http';
import { dateIn, dateOut, textIn, todayDate } from '../lib/serialize';
import { removeStored, storeImage, upload } from '../lib/files';
import { flockHealthBadges } from '../lib/healthQueries';
import { endAssignments } from '../lib/feeding';
import { documentUpload, listAnimalDocuments, uploadAnimalDocuments } from './documents';
import { sq } from '@kopeja/shared';

export const flocksRouter = Router();

const flockInclude = { location: { select: { name: true } } } satisfies Prisma.FlockInclude;
type FlockRow = Prisma.FlockGetPayload<{ include: typeof flockInclude }>;

function toDTO(f: FlockRow, mortalityTotal: number, badges?: { withdrawalEggsUntil: string | null; withdrawalMeatUntil: string | null }): FlockDTO {
  return {
    ...badges,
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
  if (!flock) throw new AppError(404, sq.errors.flocks.notFound);
  const [totals, badges] = await Promise.all([mortalityTotals(userId, [id]), flockHealthBadges(userId, [id], todayIso())]);
  return toDTO(flock, totals.get(id) ?? 0, badges.get(id));
}

async function validateLocation(userId: number, locationId: number | null) {
  if (!locationId) return;
  const loc = await prisma.location.findFirst({ where: { id: locationId, userId }, select: { id: true } });
  if (!loc) throw new AppError(400, sq.errors.cows.locationNotFound, { locationId: sq.errors.cows.locationNotFoundField });
}

type EventInput = Prisma.FlockEventCreateManyInput;
function event(userId: number, flockId: number, type: string, data?: Prisma.InputJsonObject, date: Date = todayDate()): EventInput {
  return { userId, flockId, type, eventDate: date, data };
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
  const badges = await flockHealthBadges(userId, rows.map((r) => r.id), todayIso());
  res.json(
    paged(
      rows.map((r) => toDTO(r, totals.get(r.id) ?? 0, badges.get(r.id))),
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
  const flock = await prisma.$transaction(async (tx) => {
    // A new flock always starts with every bird alive.
    const created = await tx.flock.create({
      data: { ...buildData(input), currentCount: input.startingCount, userId },
    });
    await tx.flockEvent.create({ data: event(userId, created.id, 'REGISTERED') });
    return created;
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
  const existing = await prisma.flock.findFirst({ where: { id, userId } });
  if (!existing) throw new AppError(404, sq.errors.flocks.notFound);
  await validateLocation(userId, input.locationId);
  const data = buildData(input);

  const cmp = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : (v ?? null));
  const changed = (['name', 'breed', 'purpose', 'acquiredDate', 'startingCount', 'locationId', 'notes'] as const).filter(
    (f) => cmp(existing[f]) !== cmp(data[f]),
  );
  const events: EventInput[] = [];
  if (changed.length) events.push(event(userId, id, 'UPDATED', { fields: [...changed] }));
  if (existing.currentCount !== input.currentCount) {
    events.push(event(userId, id, 'COUNT_CHANGED', { from: existing.currentCount, to: input.currentCount }));
  }
  await prisma.$transaction(async (tx) => {
    await tx.flock.update({ where: { id }, data: { ...data, currentCount: input.currentCount } });
    if (events.length) await tx.flockEvent.createMany({ data: events });
    // A flock with no hens left stops being fed.
    if (input.currentCount === 0) await endAssignments(tx, userId, { flockIds: [id] });
  });
  res.json(await loadFlock(userId, id));
});

/** Flocks are never deleted: they are archived and can be restored. */
flocksRouter.post('/:id/archive', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const r = await prisma.flock.updateMany({ where: { id, userId }, data: { status: 'ARCHIVED' } });
  if (!r.count) throw new AppError(404, sq.errors.flocks.notFound);
  await prisma.flockEvent.create({ data: event(userId, id, 'ARCHIVED') });
  await endAssignments(prisma, userId, { flockIds: [id] });
  res.json(await loadFlock(userId, id));
});

flocksRouter.post('/:id/restore', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const r = await prisma.flock.updateMany({ where: { id, userId }, data: { status: 'ACTIVE' } });
  if (!r.count) throw new AppError(404, sq.errors.flocks.notFound);
  await prisma.flockEvent.create({ data: event(userId, id, 'RESTORED') });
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
      if (!flock) throw new AppError(404, sq.errors.flocks.notFound);
      throw new AppError(
        400,
        sq.errors.flocks.tooManyDead(flock.currentCount),
        { count: sq.errors.flocks.tooManyDeadField(flock.currentCount) },
      );
    }
    await tx.flockMortality.create({
      data: { userId, flockId: id, date: dateIn(input.date)!, count: input.count, cause: textIn(input.cause) },
    });
    const left = await tx.flock.findFirst({ where: { id, userId }, select: { currentCount: true } });
    if (left && left.currentCount === 0) await endAssignments(tx, userId, { flockIds: [id] });
  });
  res.status(201).json(await loadFlock(userId, id));
});

flocksRouter.delete('/:id/mortality/:entryId', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const entryId = paramId(req, 'entryId');
  await prisma.$transaction(async (tx) => {
    const entry = await tx.flockMortality.findFirst({ where: { id: entryId, flockId: id, userId } });
    if (!entry) throw new AppError(404, sq.errors.generic.recordNotFound);
    await tx.flockMortality.delete({ where: { id: entryId } });
    await tx.flock.update({ where: { id }, data: { currentCount: { increment: entry.count } } });
  });
  res.json(await loadFlock(userId, id));
});

// ---------------------------------------------------------------- timeline

flocksRouter.get('/:id/events', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const flock = await prisma.flock.findFirst({
    where: { id, userId },
    select: { acquiredDate: true, startingCount: true },
  });
  if (!flock) throw new AppError(404, sq.errors.flocks.notFound);

  const [stored, mortality, health, generalDocs, plans] = await Promise.all([
    prisma.flockEvent.findMany({ where: { flockId: id, userId }, orderBy: [{ eventDate: 'desc' }, { id: 'desc' }] }),
    prisma.flockMortality.findMany({ where: { flockId: id, userId }, orderBy: [{ date: 'desc' }, { id: 'desc' }] }),
    prisma.healthRecord.findMany({ where: { flockId: id, userId } }),
    prisma.document.findMany({ where: { flockId: id, userId, healthRecordId: null } }),
    prisma.feedingAssignment.findMany({ where: { flockId: id, userId }, include: { plan: { select: { name: true } } } }),
  ]);

  const items: (FlockEventDTO & { sortKey: number })[] = [
    ...stored.map((e) => ({
      id: `e${e.id}`,
      type: e.type,
      eventDate: dateOut(e.eventDate)!,
      data: (e.data ?? {}) as Record<string, unknown>,
      sortKey: e.eventDate.getTime() * 1000 + (e.id % 1000),
    })),
    ...mortality.map((m) => ({
      id: `m${m.id}`,
      type: 'MORTALITY',
      eventDate: dateOut(m.date)!,
      data: { count: m.count, cause: m.cause },
      sortKey: m.date.getTime() * 1000 + (m.id % 1000),
    })),
  ];
  for (const h of health) {
    items.push({
      id: `h${h.id}`,
      type: h.kind,
      eventDate: dateOut(h.recordDate)!,
      data: {
        recordId: h.id,
        vaccineName: h.vaccineName,
        dose: h.dose,
        vetName: h.vetName,
        nextDueDate: dateOut(h.nextDueDate),
        diagnosis: h.diagnosis,
        medicine: h.medicine,
        withdrawalEggsUntil: dateOut(h.withdrawalEggsUntil),
        withdrawalMeatUntil: dateOut(h.withdrawalMeatUntil),
      },
      sortKey: h.recordDate.getTime() * 1000 + (h.id % 1000),
    });
  }
  for (const d of generalDocs) {
    items.push({
      id: `d${d.id}`,
      type: 'DOCUMENT',
      eventDate: dateOut(d.docDate ?? d.createdAt)!,
      data: { documentId: d.id, title: d.title, docType: d.docType },
      sortKey: (d.docDate ?? d.createdAt).getTime() * 1000 + (d.id % 1000),
    });
  }
  for (const a of plans) {
    items.push({
      id: `a${a.id}`,
      type: 'FEEDING_PLAN',
      eventDate: dateOut(a.startDate)!,
      data: { planName: a.plan.name, endDate: dateOut(a.endDate) },
      sortKey: a.startDate.getTime() * 1000 + (a.id % 1000),
    });
  }
  // The acquisition date is always derived from the current flock data.
  if (flock.acquiredDate) {
    items.push({
      id: 'acquired',
      type: 'ACQUIRED',
      eventDate: dateOut(flock.acquiredDate)!,
      data: { count: flock.startingCount },
      sortKey: flock.acquiredDate.getTime() * 1000,
    });
  }
  items.sort((a, b) => b.sortKey - a.sortKey);
  res.json(items.map(({ sortKey: _k, ...rest }) => rest));
});

// ---------------------------------------------------------------- photo

flocksRouter.post('/:id/photo', upload.single('photo'), async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  if (!req.file) throw new AppError(400, sq.errors.files.choosePhoto);
  const flock = await prisma.flock.findFirst({ where: { id, userId } });
  if (!flock) throw new AppError(404, sq.errors.flocks.notFound);
  const stored = await storeImage(userId, 'flocks', req.file.buffer);
  await prisma.$transaction([
    prisma.flock.update({ where: { id }, data: { photoPath: stored.path, thumbPath: stored.thumbPath } }),
    prisma.flockEvent.create({ data: event(userId, id, 'PHOTO_CHANGED', { removed: false }) }),
  ]);
  await removeStored(flock.photoPath, flock.thumbPath);
  res.json(await loadFlock(userId, id));
});

flocksRouter.delete('/:id/photo', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const flock = await prisma.flock.findFirst({ where: { id, userId } });
  if (!flock) throw new AppError(404, sq.errors.flocks.notFound);
  await prisma.$transaction([
    prisma.flock.update({ where: { id }, data: { photoPath: null, thumbPath: null } }),
    prisma.flockEvent.create({ data: event(userId, id, 'PHOTO_CHANGED', { removed: true }) }),
  ]);
  await removeStored(flock.photoPath, flock.thumbPath);
  res.json(await loadFlock(userId, id));
});

// ---------------------------------------------------------------- documents

flocksRouter.get('/:id/documents', (req, res) => listAnimalDocuments(req, res, 'flock'));
flocksRouter.post('/:id/documents', documentUpload, (req, res) => uploadAnimalDocuments(req, res, 'flock'));
