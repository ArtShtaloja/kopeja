import type { Prisma } from '@prisma/client';
import { prisma } from '../../src/db';
import { dateOf, iso, type SeedCtx } from './util';

/** Small deterministic random generator so the demo data is the same on every run. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/** Feeding plans (with history), feed logs, ~90 days of milk and eggs, and weights. */
export async function seedProduction(ctx: SeedCtx): Promise<void> {
  const { userId } = ctx;
  const rand = rng(20261119);

  // ---------------------------------------------------------------- feed types + plans
  const feed = async (name: string, pricePerKg: number) => (await prisma.feedType.create({ data: { userId, name, pricePerKg } })).id;
  const hay = await feed('Sanë', 0.15);
  const silage = await feed('Silazh', 0.06);
  const concentrate = await feed('Koncentrat', 0.35);
  const salt = await feed('Kripë minerale', 0.6);
  const layerMix = await feed('Përzierje për pula vezë', 0.42);
  const broilerFeed = await feed('Ushqim për pula mishi', 0.48);
  const wheat = await feed('Grurë', 0.3);

  const plan = async (name: string, species: 'COW' | 'CHICKEN', items: [number, number][], notes?: string) =>
    (
      await prisma.feedingPlan.create({
        data: { userId, name, species, notes: notes ?? null, items: { create: items.map(([feedTypeId, dailyAmount]) => ({ userId, feedTypeId, dailyAmount })) } },
      })
    ).id;
  const milking = await plan('Lopët që mjelen', 'COW', [[hay, 7], [silage, 18], [concentrate, 6], [salt, 0.1]], 'Dy herë në ditë: mëngjes dhe mbrëmje.');
  const heifers = await plan('Mëshqerrat', 'COW', [[hay, 5], [silage, 10], [concentrate, 2]]);
  const calves = await plan('Viçat', 'COW', [[hay, 1.5], [concentrate, 1.2]]);
  const bulls = await plan('Demat', 'COW', [[hay, 8], [silage, 15], [concentrate, 3]]);
  const layers = await plan('Pula vezë', 'CHICKEN', [[layerMix, 0.115]], 'Sasia është për një pulë në ditë.');
  const broilers = await plan('Pula mishi', 'CHICKEN', [[broilerFeed, 0.13]]);
  const local = await plan('Pula vendase', 'CHICKEN', [[wheat, 0.07]]);

  const cows = await prisma.cow.findMany({
    where: { userId, status: 'ACTIVE' },
    orderBy: { id: 'asc' },
    select: { id: true, name: true, category: true, purpose: true, sex: true, dateOfBirth: true },
  });
  const planFor = (c: (typeof cows)[number]) => (c.category === 'COW' ? milking : c.category === 'HEIFER' ? heifers : c.category === 'CALF' ? calves : bulls);

  const assignments: Prisma.FeedingAssignmentCreateManyInput[] = [];
  const onPlan: typeof cows = [];
  for (const c of cows) {
    if (c.name === 'Mimoza') continue; // one cow without a plan, to show "pa plan" on the Ushqimi page
    onPlan.push(c);
    assignments.push({ userId, planId: planFor(c), cowId: c.id, startDate: dateOf(c.name === 'Bardha' || c.name === 'Lulja' ? -60 : -200) });
  }
  // Plan history: three cows moved from the heifer plan to the milking plan two months ago
  for (const n of ['Bardha', 'Lulja', 'Zana']) {
    const id = ctx.cows.get(n)!;
    assignments.push({ userId, planId: heifers, cowId: id, startDate: dateOf(-300), endDate: dateOf(-61) });
    const cur = assignments.find((a) => a.cowId === id && !a.endDate);
    if (cur) cur.startDate = dateOf(-60);
  }
  const [f1, f2, f3] = ctx.flockIds;
  assignments.push({ userId, planId: layers, flockId: f1, startDate: dateOf(-200) });
  assignments.push({ userId, planId: broilers, flockId: f2, startDate: dateOf(-25) });
  assignments.push({ userId, planId: local, flockId: f3, startDate: dateOf(-300) });
  await prisma.feedingAssignment.createMany({ data: assignments });

  // Daily feeding log for the last 14 days (about 85% of animals on a plan are ticked each day)
  const logs: Prisma.FeedingLogCreateManyInput[] = [];
  for (let d = 0; d >= -13; d--) {
    for (const c of onPlan) if (rand() < 0.85 && !(d === 0 && rand() < 0.5)) logs.push({ userId, cowId: c.id, logDate: dateOf(d), kind: 'AS_PLAN' });
    for (const f of [f1, f2, f3]) if (rand() < 0.9) logs.push({ userId, flockId: f, logDate: dateOf(d), kind: 'AS_PLAN' });
  }
  const exception = (cow: string, day: number, feedTypeId: number | null, deltaAmount: number | null, notes: string) =>
    logs.push({ userId, cowId: ctx.cows.get(cow)!, logDate: dateOf(day), kind: 'EXCEPTION', feedTypeId, deltaAmount, notes });
  exception('Bardha', -2, concentrate, 2, 'Më shumë koncentrat pas mastitit.');
  exception('Lulja', -5, silage, -3, 'Nuk e hëngri gjithë silazhin.');
  exception('Zana', -1, null, null, 'Ushqim i ri nga furnitori, e provuam për herë të parë.');
  await prisma.feedingLog.createMany({ data: logs });

  // ---------------------------------------------------------------- milk (90 days)
  const milkers = cows.filter((c) => c.category === 'COW' && (c.purpose === 'MILK' || c.purpose === 'BOTH'));
  const farmOnlyDays = new Set([-70, -69, -41, -40, -12, -11]); // days when only the farm total was typed
  const milk: Prisma.MilkEntryCreateManyInput[] = [];
  const farmTotals: Prisma.MilkFarmTotalCreateManyInput[] = [];
  const base = new Map(milkers.map((c) => [c.id, 15 + rand() * 15])); // 15-30 L/day
  for (let d = -90; d <= 0; d++) {
    if (farmOnlyDays.has(d)) {
      const sum = milkers.reduce((s, c) => s + base.get(c.id)! * (1 - (90 + d) * 0.0008), 0);
      farmTotals.push({ userId, entryDate: dateOf(d), totalL: Math.round(sum * 10) / 10, notes: 'Vetëm totali i fermës (nuk u matën lopët një nga një).' });
      continue;
    }
    for (const c of milkers) {
      if (d < 0 && rand() < 0.05) continue; // a few missed days
      const curve = 1 - (90 + d) * 0.0008 + (rand() - 0.5) * 0.16;
      const total = Math.max(4, base.get(c.id)! * curve);
      const morning = Math.round(total * 0.56 * 10) / 10;
      const evening = Math.round(total * 0.44 * 10) / 10;
      if (d === 0) {
        if (rand() < 0.85) milk.push({ userId, cowId: c.id, entryDate: dateOf(0), morningL: morning, eveningL: null, totalL: morning });
        continue;
      }
      milk.push({ userId, cowId: c.id, entryDate: dateOf(d), morningL: morning, eveningL: evening, totalL: Math.round((morning + evening) * 10) / 10 });
    }
  }
  await prisma.milkEntry.createMany({ data: milk });
  await prisma.milkFarmTotal.createMany({ data: farmTotals });

  // ---------------------------------------------------------------- eggs (90 days)
  const flocks = await prisma.flock.findMany({ where: { userId, id: { in: [f1!, f3!] } }, include: { mortality: true } });
  const eggs: Prisma.EggEntryCreateManyInput[] = [];
  for (const f of flocks) {
    const layingRate = f.id === f1 ? 0.88 : 0.45;
    for (let d = -90; d <= 0; d++) {
      const dead = f.mortality.filter((m) => m.date <= dateOf(d)).reduce((s, m) => s + m.count, 0);
      const hens = f.startingCount - dead;
      const total = Math.round(hens * layingRate * (1 + (rand() - 0.5) * 0.12));
      eggs.push({ userId, flockId: f.id, entryDate: dateOf(d), eggsTotal: total, eggsBroken: Math.round(total * (0.01 + rand() * 0.02)), hensCount: hens });
    }
  }
  await prisma.eggEntry.createMany({ data: eggs });

  // ---------------------------------------------------------------- weights
  const weights: Prisma.WeightEntryCreateManyInput[] = [];
  for (const c of cows) {
    const ageDays = c.dateOfBirth ? Math.round((Date.now() - c.dateOfBirth.getTime()) / 86_400_000) : 700;
    const gain = c.category === 'CALF' ? 0.85 : c.category === 'HEIFER' ? 0.65 : c.category === 'BULL' ? 0.25 : 0.05;
    const startWeight = c.category === 'CALF' ? 42 : c.category === 'HEIFER' ? 320 : c.category === 'BULL' ? 820 : 560 + rand() * 70;
    const step = c.category === 'CALF' ? 14 : 30;
    const span = c.category === 'CALF' ? Math.min(ageDays, 84) : 180;
    for (let back = span; back >= 0; back -= step) {
      const kg = startWeight + gain * (span - back) * (1 + (rand() - 0.5) * 0.15);
      weights.push({ userId, cowId: c.id, weighDate: dateOf(-back), weightKg: Math.round(kg * 10) / 10, isEstimated: rand() < 0.2 });
    }
  }
  await prisma.weightEntry.createMany({ data: weights });
  void iso;
}
