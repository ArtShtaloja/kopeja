import { Router } from 'express';
import { Prisma } from '@prisma/client';
import {
  asPlannedSchema,
  assignPlanSchema,
  feedingExceptionSchema,
  feedingPlanSchema,
  todayIso,
  unassignSchema,
  type AnimalFeedingDTO,
  type AnimalRef,
  type FeedingLogDTO,
  type FeedingOverviewDTO,
  type FeedingPlanDTO,
  type FeedingTotalRow,
} from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, paramId, uid } from '../lib/http';
import { dateIn, dateOut, textIn } from '../lib/serialize';
import { assignPlan, endAssignments, planInclude, round, toPlanDTO } from '../lib/feeding';
import { animalRefs } from '../lib/healthQueries';
import { sq } from '@kopeja/shared';

export const feedingRouter = Router();

async function loadPlan(userId: number, id: number) {
  const plan = await prisma.feedingPlan.findFirst({ where: { id, userId }, include: planInclude });
  if (!plan) throw new AppError(404, sq.errors.feeding.planNotFound);
  return plan;
}

async function assertFeedTypes(userId: number, ids: number[]) {
  const found = await prisma.feedType.count({ where: { userId, id: { in: ids } } });
  if (found !== new Set(ids).size) throw new AppError(400, sq.errors.feeding.feedNotFound, { items: sq.errors.feeding.feedNotFoundField });
}

// ---------------------------------------------------------------- plans

feedingRouter.get('/plans', async (req, res) => {
  const rows = await prisma.feedingPlan.findMany({
    where: { userId: uid(req) },
    include: planInclude,
    orderBy: [{ archivedAt: 'asc' }, { species: 'asc' }, { name: 'asc' }],
  });
  res.json(rows.map(toPlanDTO));
});

feedingRouter.post('/plans', async (req, res) => {
  const userId = uid(req);
  const input = feedingPlanSchema.parse(req.body);
  await assertFeedTypes(userId, input.items.map((i) => i.feedTypeId));
  const clash = await prisma.feedingPlan.findFirst({ where: { userId, name: input.name }, select: { id: true } });
  if (clash) throw new AppError(409, sq.errors.feeding.planNameTaken, { name: sq.errors.feeding.planNameTakenField });
  const plan = await prisma.feedingPlan.create({
    data: {
      userId,
      name: input.name,
      species: input.species,
      notes: textIn(input.notes),
      items: { create: input.items.map((i) => ({ userId, feedTypeId: i.feedTypeId, dailyAmount: i.dailyAmount })) },
    },
    include: planInclude,
  });
  res.status(201).json(toPlanDTO(plan));
});

feedingRouter.put('/plans/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = feedingPlanSchema.parse(req.body);
  const existing = await loadPlan(userId, id);
  if (existing.species !== input.species && existing._count.assignments > 0) {
    throw new AppError(400, sq.errors.feeding.speciesLocked, { species: sq.errors.feeding.speciesLockedField });
  }
  await assertFeedTypes(userId, input.items.map((i) => i.feedTypeId));
  const clash = await prisma.feedingPlan.findFirst({ where: { userId, name: input.name, id: { not: id } }, select: { id: true } });
  if (clash) throw new AppError(409, sq.errors.feeding.planNameTaken, { name: sq.errors.feeding.planNameTakenField });
  await prisma.$transaction([
    prisma.feedingPlanItem.deleteMany({ where: { planId: id, userId } }),
    prisma.feedingPlan.update({
      where: { id },
      data: {
        name: input.name,
        species: input.species,
        notes: textIn(input.notes),
        items: { create: input.items.map((i) => ({ userId, feedTypeId: i.feedTypeId, dailyAmount: i.dailyAmount })) },
      },
    }),
  ]);
  res.json(toPlanDTO(await loadPlan(userId, id)));
});

feedingRouter.post('/plans/:id/archive', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  await loadPlan(userId, id);
  await prisma.feedingPlan.update({ where: { id }, data: { archivedAt: new Date() } });
  // Archived plans are no longer used: end every active assignment today.
  await prisma.feedingAssignment.updateMany({ where: { userId, planId: id, endDate: null }, data: { endDate: dateIn(todayIso()) } });
  res.json(toPlanDTO(await loadPlan(userId, id)));
});

feedingRouter.post('/plans/:id/restore', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  await loadPlan(userId, id);
  await prisma.feedingPlan.update({ where: { id }, data: { archivedAt: null } });
  res.json(toPlanDTO(await loadPlan(userId, id)));
});

feedingRouter.delete('/plans/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  await loadPlan(userId, id);
  const used = await prisma.feedingAssignment.count({ where: { userId, planId: id } });
  if (used > 0) {
    throw new AppError(409, sq.errors.feeding.planHasHistory);
  }
  await prisma.feedingPlan.delete({ where: { id } });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- assign / unassign

feedingRouter.post('/assign', async (req, res) => {
  const userId = uid(req);
  const input = assignPlanSchema.parse(req.body);
  const plan = await loadPlan(userId, input.planId);
  if (plan.archivedAt) throw new AppError(400, sq.errors.feeding.planArchived);

  let cowIds: number[] = [];
  let flockIds: number[] = [];
  let skippedInactive = 0;

  if (input.mode === 'FLOCKS') {
    if (plan.species !== 'CHICKEN') throw new AppError(400, sq.errors.feeding.planForCows);
    const flocks = await prisma.flock.findMany({ where: { userId, id: { in: input.flockIds } }, select: { id: true, status: true, currentCount: true } });
    flockIds = flocks.filter((f) => f.status === 'ACTIVE' && f.currentCount > 0).map((f) => f.id);
    skippedInactive = input.flockIds.length - flockIds.length;
  } else {
    if (plan.species !== 'COW') throw new AppError(400, sq.errors.feeding.planForChickens);
    const where: Prisma.CowWhereInput = { userId };
    if (input.mode === 'COWS') where.id = { in: input.cowIds };
    else if (input.mode === 'CATEGORY') where.category = input.category!;
    else where.locationId = input.locationId!;
    const cows = await prisma.cow.findMany({ where, select: { id: true, status: true } });
    cowIds = cows.filter((c) => c.status === 'ACTIVE').map((c) => c.id);
    skippedInactive = (input.mode === 'COWS' ? input.cowIds.length : cows.length) - cowIds.length;
  }
  if (!cowIds.length && !flockIds.length) throw new AppError(400, sq.errors.feeding.noActiveAnimals);

  const result = await prisma.$transaction((tx) => assignPlan(tx, userId, plan.id, { cowIds, flockIds }, input.startDate));
  res.json({ ...result, skippedInactive });
});

feedingRouter.post('/unassign', async (req, res) => {
  const userId = uid(req);
  const input = unassignSchema.parse(req.body);
  const ended = await endAssignments(prisma, userId, { cowIds: input.cowIds, flockIds: input.flockIds }, input.endDate);
  res.json({ ended });
});

// ---------------------------------------------------------------- overview (Ushqimi page)

feedingRouter.get('/overview', async (req, res) => {
  const userId = uid(req);
  const today = todayIso();

  const [plans, assignments, activeCowCount, activeFlocks, fedLogs] = await Promise.all([
    prisma.feedingPlan.findMany({ where: { userId }, include: planInclude, orderBy: [{ archivedAt: 'asc' }, { species: 'asc' }, { name: 'asc' }] }),
    prisma.feedingAssignment.findMany({
      where: { userId, endDate: null },
      include: { cow: { select: { status: true } }, flock: { select: { status: true, currentCount: true } } },
    }),
    prisma.cow.count({ where: { userId, status: 'ACTIVE' } }),
    prisma.flock.count({ where: { userId, status: 'ACTIVE', currentCount: { gt: 0 } } }),
    prisma.feedingLog.findMany({
      where: { userId, logDate: dateIn(today)!, kind: 'AS_PLAN' },
      select: { cowId: true, flockId: true },
    }),
  ]);

  // Only active animals count (a sold cow or an empty flock never adds to the feed totals).
  const live = assignments.filter(
    (a) => (a.cowId && a.cow?.status === 'ACTIVE') || (a.flockId && a.flock?.status === 'ACTIVE' && a.flock.currentCount > 0),
  );

  const byPlan = new Map<number, { cowIds: number[]; flockIds: number[]; animals: number }>();
  const multiplier = new Map<number, number>(); // planId -> total "animal units" (cows = 1, flocks = hens)
  for (const a of live) {
    const e = byPlan.get(a.planId) ?? { cowIds: [], flockIds: [], animals: 0 };
    if (a.cowId) e.cowIds.push(a.cowId);
    if (a.flockId) e.flockIds.push(a.flockId);
    e.animals += 1;
    byPlan.set(a.planId, e);
    multiplier.set(a.planId, (multiplier.get(a.planId) ?? 0) + (a.cowId ? 1 : (a.flock?.currentCount ?? 0)));
  }

  const totalsMap = new Map<number, FeedingTotalRow>();
  for (const p of plans) {
    const units = multiplier.get(p.id) ?? 0;
    if (!units) continue;
    for (const item of p.items) {
      const kg = Number(item.dailyAmount) * units;
      const price = item.feedType.pricePerKg === null ? null : Number(item.feedType.pricePerKg);
      const row = totalsMap.get(item.feedTypeId) ?? {
        feedTypeId: item.feedTypeId,
        feedTypeName: item.feedType.name,
        kgPerDay: 0,
        kgPerMonth: 0,
        costPerDay: price === null ? null : 0,
        costPerMonth: price === null ? null : 0,
      };
      row.kgPerDay += kg;
      if (price !== null && row.costPerDay !== null) row.costPerDay += kg * price;
      totalsMap.set(item.feedTypeId, row);
    }
  }
  const totals = [...totalsMap.values()]
    .map((r) => ({
      ...r,
      kgPerDay: round(r.kgPerDay),
      kgPerMonth: round(r.kgPerDay * 30),
      costPerDay: r.costPerDay === null ? null : round(r.costPerDay),
      costPerMonth: r.costPerDay === null ? null : round(r.costPerDay * 30),
    }))
    .sort((a, b) => b.kgPerDay - a.kgPerDay);
  const allPriced = totals.length > 0 && totals.every((t) => t.costPerDay !== null);

  const refs = await animalRefs(
    userId,
    [...byPlan.values()].flatMap((e) => e.cowIds.slice(0, 8)),
    [...byPlan.values()].flatMap((e) => e.flockIds.slice(0, 8)),
  );
  const planDTOs = plans.map((p) => {
    const e = byPlan.get(p.id);
    const animals: AnimalRef[] = e
      ? [...e.cowIds.slice(0, 8).map((id) => refs.cows.get(id)), ...e.flockIds.slice(0, 8).map((id) => refs.flocks.get(id))].filter((a): a is AnimalRef => !!a)
      : [];
    return { ...toPlanDTO(p), assignedCount: e?.animals ?? 0, animals, animalsTotal: e?.animals ?? 0 };
  });

  const cowsOnPlan = live.filter((a) => a.cowId).length;
  const flocksOnPlan = live.filter((a) => a.flockId).length;
  const liveKeys = new Set(live.map((a) => `${a.cowId ? 'c' + a.cowId : 'f' + a.flockId}`));
  const body: FeedingOverviewDTO = {
    plans: planDTOs,
    totals,
    dailyCost: allPriced ? round(totals.reduce((s, t) => s + (t.costPerDay ?? 0), 0)) : null,
    monthlyCost: allPriced ? round(totals.reduce((s, t) => s + (t.costPerMonth ?? 0), 0)) : null,
    animalsOnPlan: live.length,
    withoutPlan: { cows: Math.max(0, activeCowCount - cowsOnPlan), flocks: Math.max(0, activeFlocks - flocksOnPlan) },
    fedToday: fedLogs.filter((l) => liveKeys.has(l.cowId ? 'c' + l.cowId : 'f' + l.flockId)).length,
  };
  res.json(body);
});

// ---------------------------------------------------------------- per-animal tab data

async function animalFeeding(userId: number, kind: 'cow' | 'flock', id: number): Promise<AnimalFeedingDTO> {
  const where = kind === 'cow' ? { cowId: id } : { flockId: id };
  const animal =
    kind === 'cow'
      ? await prisma.cow.findFirst({ where: { id, userId }, select: { id: true } })
      : await prisma.flock.findFirst({ where: { id, userId }, select: { id: true, currentCount: true } });
  if (!animal) throw new AppError(404, kind === 'cow' ? sq.errors.cows.notFound : sq.errors.flocks.notFound);

  const today = todayIso();
  const [assignments, logs, fedToday] = await Promise.all([
    prisma.feedingAssignment.findMany({
      where: { userId, ...where },
      include: { plan: { include: planInclude } },
      orderBy: [{ startDate: 'desc' }, { id: 'desc' }],
    }),
    prisma.feedingLog.findMany({
      where: { userId, ...where },
      include: { feedType: { select: { name: true } } },
      orderBy: [{ logDate: 'desc' }, { id: 'desc' }],
      take: 60,
    }),
    prisma.feedingLog.count({ where: { userId, ...where, kind: 'AS_PLAN', logDate: dateIn(today)! } }),
  ]);
  const active = assignments.find((a) => !a.endDate);
  const current = active
    ? { id: active.id, planId: active.planId, planName: active.plan.name, startDate: dateOut(active.startDate)!, endDate: null, plan: toPlanDTO(active.plan) }
    : null;
  const body: AnimalFeedingDTO = {
    current,
    history: assignments.map((a) => ({
      id: a.id,
      planId: a.planId,
      planName: a.plan.name,
      startDate: dateOut(a.startDate)!,
      endDate: dateOut(a.endDate),
    })),
    logs: logs.map<FeedingLogDTO>((l) => ({
      id: l.id,
      logDate: dateOut(l.logDate)!,
      kind: l.kind,
      feedTypeId: l.feedTypeId,
      feedTypeName: l.feedType?.name ?? null,
      deltaAmount: l.deltaAmount === null ? null : Number(l.deltaAmount),
      notes: l.notes,
    })),
    fedToday: fedToday > 0,
  };
  if (kind === 'flock' && current && 'currentCount' in animal) {
    const hens = (animal as { currentCount: number }).currentCount;
    body.flockDailyTotals = current.plan.items.map((i) => ({ feedTypeName: i.feedTypeName, kg: round(i.dailyAmount * hens) }));
  }
  return body;
}

feedingRouter.get('/animal/cow/:id', async (req, res) => {
  res.json(await animalFeeding(uid(req), 'cow', paramId(req)));
});
feedingRouter.get('/animal/flock/:id', async (req, res) => {
  res.json(await animalFeeding(uid(req), 'flock', paramId(req)));
});

// ---------------------------------------------------------------- daily log

/** One tap: "Sot u ushqyen sipas planit". Skips animals already logged for that date and inactive ones. */
feedingRouter.post('/logs/as-planned', async (req, res) => {
  const userId = uid(req);
  const input = asPlannedSchema.parse(req.body);
  const date = dateIn(input.date)!;

  const where: Prisma.FeedingAssignmentWhereInput = { userId, endDate: null };
  if (!input.all) {
    where.OR = [
      ...(input.cowIds.length ? [{ cowId: { in: input.cowIds } }] : []),
      ...(input.flockIds.length ? [{ flockId: { in: input.flockIds } }] : []),
    ];
    if (!where.OR.length) throw new AppError(400, sq.errors.feeding.chooseAnimal);
  }
  const assignments = await prisma.feedingAssignment.findMany({
    where,
    include: { cow: { select: { status: true } }, flock: { select: { status: true, currentCount: true } } },
  });
  const eligible = assignments.filter(
    (a) => (a.cowId && a.cow?.status === 'ACTIVE') || (a.flockId && a.flock?.status === 'ACTIVE' && a.flock.currentCount > 0),
  );
  const already = await prisma.feedingLog.findMany({
    where: { userId, logDate: date, kind: 'AS_PLAN' },
    select: { cowId: true, flockId: true },
  });
  const done = new Set(already.map((l) => (l.cowId ? 'c' + l.cowId : 'f' + l.flockId)));
  const fresh = eligible.filter((a) => !done.has(a.cowId ? 'c' + a.cowId : 'f' + a.flockId));
  if (fresh.length) {
    await prisma.feedingLog.createMany({
      data: fresh.map((a) => ({ userId, cowId: a.cowId, flockId: a.flockId, logDate: date, kind: 'AS_PLAN' as const })),
    });
  }
  res.status(201).json({ logged: fresh.length, alreadyLogged: eligible.length - fresh.length });
});

feedingRouter.post('/logs', async (req, res) => {
  const userId = uid(req);
  const input = feedingExceptionSchema.parse(req.body);
  const animal = input.cowId
    ? await prisma.cow.findFirst({ where: { id: input.cowId, userId }, select: { id: true } })
    : await prisma.flock.findFirst({ where: { id: input.flockId!, userId }, select: { id: true } });
  if (!animal) throw new AppError(404, sq.errors.feeding.animalNotFound);
  if (input.feedTypeId) await assertFeedTypes(userId, [input.feedTypeId]);
  const log = await prisma.feedingLog.create({
    data: {
      userId,
      cowId: input.cowId,
      flockId: input.flockId,
      logDate: dateIn(input.logDate)!,
      kind: 'EXCEPTION',
      feedTypeId: input.feedTypeId,
      deltaAmount: input.deltaAmount,
      notes: textIn(input.notes),
    },
  });
  res.status(201).json({ id: log.id });
});

feedingRouter.delete('/logs/:id', async (req, res) => {
  const userId = uid(req);
  const r = await prisma.feedingLog.deleteMany({ where: { id: paramId(req), userId } });
  if (!r.count) throw new AppError(404, sq.errors.feeding.logNotFound);
  res.json({ ok: true });
});

export type { FeedingPlanDTO };
