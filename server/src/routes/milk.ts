import { Router } from 'express';
import {
  addDays,
  isValidIsoDate,
  milkEntriesSchema,
  milkFarmTotalSchema,
  seriesQuerySchema,
  todayIso,
  MILKING_CATEGORIES,
  type MilkFarmDTO,
  type MilkSeriesDTO,
  type MilkSheetDTO,
} from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, paramId, uid } from '../lib/http';
import { dateIn, dateOut, textIn } from '../lib/serialize';
import { farmDaily } from '../lib/milkFarm';
import { sq } from '@kopeja/shared';

export const milkRouter = Router();

const num = (d: { toNumber(): number } | null | undefined): number | null => (d ? d.toNumber() : null);
const r1 = (n: number) => Math.round(n * 10) / 10;

function dateParam(v: unknown): string {
  if (typeof v === 'string' && isValidIsoDate(v)) return v;
  return todayIso();
}

/** Cows that appear on the milking screen: active females (cow / heifer) with purpose milk or both. */
const milkingWhere = (userId: number) =>
  ({
    userId,
    status: 'ACTIVE' as const,
    sex: 'FEMALE' as const,
    category: { in: [...MILKING_CATEGORIES] },
    purpose: { in: ['MILK', 'BOTH'] as ('MILK' | 'BOTH')[] },
  });

// ---------------------------------------------------------------- fast entry sheet

milkRouter.get('/sheet', async (req, res) => {
  const userId = uid(req);
  const date = dateParam(req.query.date);
  const yesterday = addDays(date, -1);

  const cows = await prisma.cow.findMany({
    where: milkingWhere(userId),
    orderBy: { earTag: 'asc' },
    select: {
      id: true,
      earTag: true,
      name: true,
      category: true,
      location: { select: { name: true } },
      photos: { select: { id: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: 1 },
    },
  });
  const ids = cows.map((c) => c.id);
  const [entries, withdrawals, farmTotal] = await Promise.all([
    prisma.milkEntry.findMany({ where: { userId, cowId: { in: ids }, entryDate: { in: [dateIn(date)!, dateIn(yesterday)!] } } }),
    prisma.healthRecord.findMany({
      where: { userId, cowId: { in: ids }, recordDate: { lte: dateIn(date)! }, withdrawalMilkUntil: { gte: dateIn(date)! } },
      select: { cowId: true, withdrawalMilkUntil: true },
    }),
    prisma.milkFarmTotal.findFirst({ where: { userId, entryDate: dateIn(date)! } }),
  ]);
  const today = new Map<number, (typeof entries)[number]>();
  const prev = new Map<number, (typeof entries)[number]>();
  for (const e of entries) (dateOut(e.entryDate) === date ? today : prev).set(e.cowId, e);
  const until = new Map<number, string>();
  for (const w of withdrawals) {
    const d = dateOut(w.withdrawalMilkUntil)!;
    if (!until.has(w.cowId!) || d > until.get(w.cowId!)!) until.set(w.cowId!, d);
  }
  const body: MilkSheetDTO = {
    date,
    cows: cows.map((c) => ({
      id: c.id,
      earTag: c.earTag,
      name: c.name,
      category: c.category,
      locationName: c.location?.name ?? null,
      photoId: c.photos[0]?.id ?? null,
      morningL: num(today.get(c.id)?.morningL),
      eveningL: num(today.get(c.id)?.eveningL),
      totalL: num(today.get(c.id)?.totalL),
      yesterdayL: num(prev.get(c.id)?.totalL),
      withdrawalUntil: until.get(c.id) ?? null,
    })),
    farmTotal: farmTotal ? { totalL: Number(farmTotal.totalL), notes: farmTotal.notes } : null,
    cowsSumL: r1([...today.values()].reduce((s, e) => s + Number(e.totalL), 0)),
    yesterdaySumL: r1([...prev.values()].reduce((s, e) => s + Number(e.totalL), 0)),
  };
  res.json(body);
});

/** Saves every row of the fast entry screen at once. A row with both fields empty clears that cow's entry. */
milkRouter.put('/entries', async (req, res) => {
  const userId = uid(req);
  const input = milkEntriesSchema.parse(req.body);
  const date = dateIn(input.date)!;
  const ids = [...new Set(input.entries.map((e) => e.cowId))];
  const cows = await prisma.cow.findMany({ where: { userId, id: { in: ids } }, select: { id: true, status: true } });
  if (cows.length !== ids.length) throw new AppError(400, sq.errors.milk.cowNotFound);
  if (cows.some((c) => c.status !== 'ACTIVE')) throw new AppError(400, sq.errors.milk.inactiveCows);

  let saved = 0;
  let cleared = 0;
  await prisma.$transaction(async (tx) => {
    for (const e of input.entries) {
      if (e.morningL === null && e.eveningL === null) {
        cleared += (await tx.milkEntry.deleteMany({ where: { userId, cowId: e.cowId, entryDate: date } })).count;
        continue;
      }
      const total = r1((e.morningL ?? 0) + (e.eveningL ?? 0));
      await tx.milkEntry.upsert({
        where: { userId_cowId_entryDate: { userId, cowId: e.cowId, entryDate: date } },
        create: { userId, cowId: e.cowId, entryDate: date, morningL: e.morningL, eveningL: e.eveningL, totalL: total },
        update: { morningL: e.morningL, eveningL: e.eveningL, totalL: total },
      });
      saved += 1;
    }
  });
  res.json({ saved, cleared });
});

// ---------------------------------------------------------------- farm total for a day

milkRouter.put('/farm-total', async (req, res) => {
  const userId = uid(req);
  const input = milkFarmTotalSchema.parse(req.body);
  const date = dateIn(input.date)!;
  const row = await prisma.milkFarmTotal.upsert({
    where: { userId_entryDate: { userId, entryDate: date } },
    create: { userId, entryDate: date, totalL: input.totalL, notes: textIn(input.notes) },
    update: { totalL: input.totalL, notes: textIn(input.notes) },
  });
  res.json({ date: input.date, totalL: Number(row.totalL), notes: row.notes });
});

milkRouter.delete('/farm-total', async (req, res) => {
  const date = dateParam(req.query.date);
  await prisma.milkFarmTotal.deleteMany({ where: { userId: uid(req), entryDate: dateIn(date)! } });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- farm charts

milkRouter.get('/farm', async (req, res) => {
  const userId = uid(req);
  const today = todayIso();
  const to = typeof req.query.to === 'string' && isValidIsoDate(req.query.to) ? req.query.to : today;
  const from = typeof req.query.from === 'string' && isValidIsoDate(req.query.from) ? req.query.from : addDays(to, -29);
  if (from > to) throw new AppError(400, sq.errors.generic.invalidRange);
  if (addDays(from, 800) < to) throw new AppError(400, sq.errors.generic.rangeTooLong);

  const monthsFrom = `${addDays(`${to.slice(0, 7)}-01`, 0).slice(0, 7)}-01`;
  const [y, m] = monthsFrom.split('-').map(Number) as [number, number];
  const startMonth = new Date(Date.UTC(y, m - 1 - 11, 1)).toISOString().slice(0, 10);
  const all = await farmDaily(userId, startMonth < from ? startMonth : from, to);

  const monthly = new Map<string, { totalL: number; days: number }>();
  for (const d of all) {
    if (d.date < startMonth) continue;
    const key = d.date.slice(0, 7);
    const e = monthly.get(key) ?? { totalL: 0, days: 0 };
    e.totalL += d.totalL;
    e.days += 1;
    monthly.set(key, e);
  }
  const body: MilkFarmDTO = {
    from,
    to,
    daily: all.filter((d) => d.date >= from && d.date <= to),
    monthly: [...monthly.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, e]) => ({ month, totalL: r1(e.totalL), days: e.days, averagePerDayL: r1(e.totalL / e.days) })),
  };
  res.json(body);
});

// ---------------------------------------------------------------- one cow

milkRouter.get('/cow/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const { days } = seriesQuerySchema.parse(req.query);
  const cow = await prisma.cow.findFirst({ where: { id, userId }, select: { id: true } });
  if (!cow) throw new AppError(404, sq.errors.cows.notFound);
  const to = todayIso();
  const from = addDays(to, -(days - 1));
  const rows = await prisma.milkEntry.findMany({
    where: { userId, cowId: id, entryDate: { gte: dateIn(from)!, lte: dateIn(to)! } },
    orderBy: { entryDate: 'asc' },
  });
  const points = rows.map((r) => ({
    date: dateOut(r.entryDate)!,
    morningL: num(r.morningL),
    eveningL: num(r.eveningL),
    totalL: Number(r.totalL),
  }));
  const best = points.reduce<{ date: string; totalL: number } | null>((b, p) => (!b || p.totalL > b.totalL ? { date: p.date, totalL: p.totalL } : b), null);
  const body: MilkSeriesDTO = {
    days,
    points,
    averageL: points.length ? r1(points.reduce((s, p) => s + p.totalL, 0) / points.length) : null,
    best,
    entries: points.length,
  };
  res.json(body);
});
