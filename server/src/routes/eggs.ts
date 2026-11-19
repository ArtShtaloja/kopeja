import { Router } from 'express';
import {
  addDays,
  eggEntriesSchema,
  isValidIsoDate,
  seriesQuerySchema,
  todayIso,
  type EggFarmDTO,
  type EggSeriesDTO,
  type EggSheetDTO,
} from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, paramId, uid } from '../lib/http';
import { dateIn, dateOut } from '../lib/serialize';
import { sq } from '@kopeja/shared';

export const eggsRouter = Router();

const r1 = (n: number) => Math.round(n * 10) / 10;
const rate = (eggs: number, hens: number) => (hens > 0 ? r1((eggs / hens) * 100) : null);

function dateParam(v: unknown): string {
  return typeof v === 'string' && isValidIsoDate(v) ? v : todayIso();
}

/** Flocks on the egg screen: active, with hens, and kept for eggs (purpose eggs or both). */
const layingWhere = (userId: number) => ({
  userId,
  status: 'ACTIVE' as const,
  currentCount: { gt: 0 },
  purpose: { in: ['EGGS', 'BOTH'] as ('EGGS' | 'BOTH')[] },
});

eggsRouter.get('/sheet', async (req, res) => {
  const userId = uid(req);
  const date = dateParam(req.query.date);
  const yesterday = addDays(date, -1);
  const flocks = await prisma.flock.findMany({
    where: layingWhere(userId),
    orderBy: { name: 'asc' },
    select: { id: true, name: true, currentCount: true, photoPath: true, location: { select: { name: true } } },
  });
  const ids = flocks.map((f) => f.id);
  const [entries, withdrawals] = await Promise.all([
    prisma.eggEntry.findMany({ where: { userId, flockId: { in: ids }, entryDate: { in: [dateIn(date)!, dateIn(yesterday)!] } } }),
    prisma.healthRecord.findMany({
      where: { userId, flockId: { in: ids }, recordDate: { lte: dateIn(date)! }, withdrawalEggsUntil: { gte: dateIn(date)! } },
      select: { flockId: true, withdrawalEggsUntil: true },
    }),
  ]);
  const today = new Map<number, (typeof entries)[number]>();
  const prev = new Map<number, (typeof entries)[number]>();
  for (const e of entries) (dateOut(e.entryDate) === date ? today : prev).set(e.flockId, e);
  const until = new Map<number, string>();
  for (const w of withdrawals) {
    const d = dateOut(w.withdrawalEggsUntil)!;
    if (!until.has(w.flockId!) || d > until.get(w.flockId!)!) until.set(w.flockId!, d);
  }
  const body: EggSheetDTO = {
    date,
    flocks: flocks.map((f) => ({
      id: f.id,
      name: f.name,
      currentCount: f.currentCount,
      locationName: f.location?.name ?? null,
      photoId: f.photoPath ? f.id : null,
      eggsTotal: today.get(f.id)?.eggsTotal ?? null,
      eggsBroken: today.get(f.id)?.eggsBroken ?? null,
      yesterdayTotal: prev.get(f.id)?.eggsTotal ?? null,
      withdrawalUntil: until.get(f.id) ?? null,
    })),
  };
  res.json(body);
});

/** Saves the egg counts of all flocks at once. */
eggsRouter.put('/entries', async (req, res) => {
  const userId = uid(req);
  const input = eggEntriesSchema.parse(req.body);
  const date = dateIn(input.date)!;
  const ids = [...new Set(input.entries.map((e) => e.flockId))];
  const flocks = await prisma.flock.findMany({ where: { userId, id: { in: ids } }, select: { id: true, status: true, currentCount: true } });
  if (flocks.length !== ids.length) throw new AppError(400, sq.errors.eggs.flockNotFound);
  if (flocks.some((f) => f.status !== 'ACTIVE' || f.currentCount <= 0)) {
    throw new AppError(400, sq.errors.eggs.inactiveFlocks);
  }
  const hens = new Map(flocks.map((f) => [f.id, f.currentCount]));
  await prisma.$transaction(
    input.entries.map((e) =>
      prisma.eggEntry.upsert({
        where: { userId_flockId_entryDate: { userId, flockId: e.flockId, entryDate: date } },
        // hens_count is a snapshot taken when the day is first recorded
        create: { userId, flockId: e.flockId, entryDate: date, eggsTotal: e.eggsTotal, eggsBroken: e.eggsBroken, hensCount: hens.get(e.flockId)! },
        update: { eggsTotal: e.eggsTotal, eggsBroken: e.eggsBroken },
      }),
    ),
  );
  res.json({ saved: input.entries.length });
});

eggsRouter.delete('/entries', async (req, res) => {
  const userId = uid(req);
  const flockId = Number(req.query.flockId);
  if (!Number.isInteger(flockId)) throw new AppError(400, sq.errors.flocks.notValid);
  await prisma.eggEntry.deleteMany({ where: { userId, flockId, entryDate: dateIn(dateParam(req.query.date))! } });
  res.json({ ok: true });
});

eggsRouter.get('/farm', async (req, res) => {
  const userId = uid(req);
  const to = typeof req.query.to === 'string' && isValidIsoDate(req.query.to) ? req.query.to : todayIso();
  const from = typeof req.query.from === 'string' && isValidIsoDate(req.query.from) ? req.query.from : addDays(to, -29);
  if (from > to) throw new AppError(400, sq.errors.generic.invalidRange);
  const rows = await prisma.eggEntry.groupBy({
    by: ['entryDate'],
    where: { userId, entryDate: { gte: dateIn(from)!, lte: dateIn(to)! } },
    _sum: { eggsTotal: true, eggsBroken: true },
    _count: { _all: true },
    orderBy: { entryDate: 'asc' },
  });
  const body: EggFarmDTO = {
    from,
    to,
    daily: rows.map((r) => ({
      date: dateOut(r.entryDate)!,
      eggsTotal: r._sum.eggsTotal ?? 0,
      eggsBroken: r._sum.eggsBroken ?? 0,
      flocksRecorded: r._count._all,
    })),
  };
  res.json(body);
});

eggsRouter.get('/flock/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const { days } = seriesQuerySchema.parse(req.query);
  const flock = await prisma.flock.findFirst({ where: { id, userId }, select: { id: true } });
  if (!flock) throw new AppError(404, sq.errors.flocks.notFound);
  const to = todayIso();
  const rows = await prisma.eggEntry.findMany({
    where: { userId, flockId: id, entryDate: { gte: dateIn(addDays(to, -(days - 1)))!, lte: dateIn(to)! } },
    orderBy: { entryDate: 'asc' },
  });
  const points = rows.map((r) => ({
    date: dateOut(r.entryDate)!,
    eggsTotal: r.eggsTotal,
    eggsBroken: r.eggsBroken,
    hensCount: r.hensCount,
    ratePct: rate(r.eggsTotal, r.hensCount),
  }));
  const rated = points.filter((p) => p.ratePct !== null);
  const best = points.reduce<{ date: string; eggsTotal: number } | null>((b, p) => (!b || p.eggsTotal > b.eggsTotal ? { date: p.date, eggsTotal: p.eggsTotal } : b), null);
  const body: EggSeriesDTO = {
    days,
    points,
    averageRatePct: rated.length ? r1(rated.reduce((s, p) => s + p.ratePct!, 0) / rated.length) : null,
    best,
    entries: points.length,
  };
  res.json(body);
});
