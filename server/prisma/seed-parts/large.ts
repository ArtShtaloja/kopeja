import type { AnimalStatus, CowCategory, CowPurpose, Prisma, Sex } from '@prisma/client';
import { computeBreeding } from '@kopeja/shared';
import { prisma } from '../../src/db';
import { dateOf, iso } from './util';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

const NAMES = ['Bardha', 'Lulja', 'Zana', 'Mira', 'Rrezja', 'Hana', 'Shpresa', 'Pepa', 'Vjosa', 'Dardana', 'Flutura', 'Ema', 'Nora', 'Era', 'Besa', 'Drita', 'Kuqja', 'Teuta', 'Blerina', 'Lisi', 'Pika', 'Bora', 'Dafina', 'Arta', 'Liridona', 'Gentiana', 'Valdete', 'Rozafa'];
const BREEDS = ['Simental', 'Holstein-Friesian', 'Montbéliarde', 'Brown Swiss', 'Busha'];

/**
 * ~1,500 cows, 40 flocks and months of production data, to check that lists, search, the dashboard and the
 * reports stay fast. Written with bulk inserts so it takes seconds.
 */
export async function seedLarge(userId: number): Promise<void> {
  const rand = rng(7);
  const t0 = Date.now();

  await prisma.location.createMany({ data: Array.from({ length: 14 }, (_, i) => ({ userId, name: i < 10 ? `Stalla ${i + 1}` : ['Kullota e jashtme', 'Karantina', 'Stalla e viçave', 'Koteci 1'][i - 10]! })) });
  const locs = await prisma.location.findMany({ where: { userId }, select: { id: true } });
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)]!;

  // cows
  type Row = Prisma.CowCreateManyInput;
  const rows: Row[] = [];
  const make = (n: number, category: CowCategory, sex: Sex, purpose: CowPurpose, ageMin: number, ageMax: number, status: AnimalStatus = 'ACTIVE') => {
    for (let i = 0; i < n; i++) {
      const idx = rows.length + 1;
      const age = Math.floor(ageMin + rand() * (ageMax - ageMin));
      rows.push({
        userId,
        earTag: `XK-2${String(idx).padStart(7, '0')}`,
        name: `${pick(NAMES)} ${idx}`,
        category,
        sex,
        breed: pick(BREEDS),
        dateOfBirth: dateOf(-age),
        purpose,
        locationId: pick(locs).id,
        origin: rand() < 0.2 ? 'BOUGHT' : 'BORN_ON_FARM',
        status,
        statusDate: status === 'ACTIVE' ? null : dateOf(-Math.floor(rand() * 300)),
        statusReason: status === 'ACTIVE' ? null : 'Të dhëna demo',
        createdAt: new Date(Date.now() - (1500 - idx) * 60_000),
      });
    }
  };
  make(640, 'COW', 'FEMALE', 'MILK', 900, 3000);
  make(120, 'COW', 'FEMALE', 'BOTH', 900, 3000);
  make(220, 'HEIFER', 'FEMALE', 'MILK', 400, 800);
  make(260, 'CALF', 'FEMALE', 'MILK', 5, 200);
  make(40, 'BULL', 'MALE', 'MEAT', 800, 2000);
  make(120, 'COW', 'FEMALE', 'MILK', 1200, 3500, 'SOLD');
  make(60, 'COW', 'FEMALE', 'BOTH', 1500, 4000, 'DEAD');
  make(40, 'BULL', 'MALE', 'MEAT', 700, 1500, 'SLAUGHTERED');
  for (let i = 0; i < rows.length; i += 500) await prisma.cow.createMany({ data: rows.slice(i, i + 500) });
  const cows = await prisma.cow.findMany({ where: { userId }, select: { id: true, category: true, status: true, purpose: true, sex: true } });
  const active = cows.filter((c) => c.status === 'ACTIVE');
  console.log(`  cows: ${cows.length} (${active.length} active)  ${Date.now() - t0} ms`);

  // flocks + eggs
  await prisma.flock.createMany({
    data: Array.from({ length: 40 }, (_, i) => ({
      userId,
      name: `Tufa ${i + 1}`,
      breed: i % 3 === 0 ? 'Lohmann Brown' : 'ISA Brown',
      purpose: i % 5 === 0 ? ('MEAT' as const) : ('EGGS' as const),
      acquiredDate: dateOf(-200),
      startingCount: 300 + i * 10,
      currentCount: 280 + i * 10,
      locationId: pick(locs).id,
    })),
  });
  const flocks = await prisma.flock.findMany({ where: { userId }, select: { id: true, currentCount: true, purpose: true } });
  const eggs: Prisma.EggEntryCreateManyInput[] = [];
  for (const f of flocks.filter((x) => x.purpose === 'EGGS')) {
    for (let d = -90; d <= 0; d++) eggs.push({ userId, flockId: f.id, entryDate: dateOf(d), eggsTotal: Math.round(f.currentCount * (0.78 + rand() * 0.14)), eggsBroken: Math.round(rand() * 6), hensCount: f.currentCount });
  }
  for (let i = 0; i < eggs.length; i += 2000) await prisma.eggEntry.createMany({ data: eggs.slice(i, i + 2000) });

  // vaccines
  const tpl = await prisma.vaccineTemplate.create({ data: { userId, species: 'COW', name: 'Antraks', repeatIntervalDays: 365 } });
  const health: Prisma.HealthRecordCreateManyInput[] = [];
  for (const c of active.filter((x) => x.category !== 'CALF')) {
    const due = Math.floor(-30 + rand() * 330);
    health.push({ userId, kind: 'VACCINATION', cowId: c.id, recordDate: dateOf(due - 365), vaccineTemplateId: tpl.id, vaccineName: 'Antraks', vaccineKey: `t:${tpl.id}`, nextDueDate: dateOf(due), vetName: 'Dr. Besnik Krasniqi' });
    if (rand() < 0.1) health.push({ userId, kind: 'TREATMENT', cowId: c.id, recordDate: dateOf(-3), diagnosis: 'Mastit', medicine: 'Penicilinë', withdrawalMilkDays: 7, withdrawalMilkUntil: dateOf(4), withdrawalMeatDays: 14, withdrawalMeatUntil: dateOf(11) });
  }
  for (let i = 0; i < health.length; i += 2000) await prisma.healthRecord.createMany({ data: health.slice(i, i + 2000) });

  // milk: every milking cow, 90 days
  const milkers = active.filter((c) => c.category === 'COW' && c.sex === 'FEMALE' && (c.purpose === 'MILK' || c.purpose === 'BOTH'));
  let milkRows = 0;
  let batch: Prisma.MilkEntryCreateManyInput[] = [];
  for (const c of milkers) {
    const base = 14 + rand() * 16;
    for (let d = -90; d <= 0; d++) {
      if (rand() < 0.04) continue;
      const morning = Math.round(base * 0.56 * (0.9 + rand() * 0.2) * 10) / 10;
      const evening = Math.round(base * 0.44 * (0.9 + rand() * 0.2) * 10) / 10;
      batch.push({ userId, cowId: c.id, entryDate: dateOf(d), morningL: morning, eveningL: evening, totalL: Math.round((morning + evening) * 10) / 10 });
      if (batch.length >= 5000) {
        await prisma.milkEntry.createMany({ data: batch });
        milkRows += batch.length;
        batch = [];
      }
    }
  }
  if (batch.length) {
    await prisma.milkEntry.createMany({ data: batch });
    milkRows += batch.length;
  }
  console.log(`  milk entries: ${milkRows}  ${Date.now() - t0} ms`);

  // weights + breeding
  const weights: Prisma.WeightEntryCreateManyInput[] = [];
  for (const c of active) for (let k = 0; k < 3; k++) weights.push({ userId, cowId: c.id, weighDate: dateOf(-60 * k), weightKg: Math.round((400 + rand() * 250) * 10) / 10 });
  for (let i = 0; i < weights.length; i += 2000) await prisma.weightEntry.createMany({ data: weights.slice(i, i + 2000) });

  const females = milkers.slice(0, 450);
  const events: Prisma.BreedingEventCreateManyInput[] = [];
  for (const c of females) {
    const insem = -Math.floor(rand() * 290);
    events.push({ userId, cowId: c.id, kind: 'INSEMINATION', eventDate: dateOf(insem), inseminationType: 'ARTIFICIAL', semenCode: 'HOL-7731' });
    if (insem < -40) events.push({ userId, cowId: c.id, kind: 'PREGNANCY_CHECK', eventDate: dateOf(insem + 35), checkResult: rand() < 0.8 ? 'POSITIVE' : 'NEGATIVE' });
  }
  for (let i = 0; i < events.length; i += 2000) await prisma.breedingEvent.createMany({ data: events.slice(i, i + 2000) });
  const saved = await prisma.breedingEvent.findMany({ where: { userId }, select: { id: true, cowId: true, kind: true, eventDate: true, checkResult: true } });
  const byCow = new Map<number, typeof saved>();
  for (const e of saved) byCow.set(e.cowId, [...(byCow.get(e.cowId) ?? []), e]);
  const updates = [...byCow.entries()].map(([cowId, list]) => {
    const cache = computeBreeding(list.map((e) => ({ id: e.id, kind: e.kind, eventDate: e.eventDate.toISOString().slice(0, 10), checkResult: e.checkResult })));
    return prisma.cow.update({
      where: { id: cowId },
      data: {
        breedingState: cache.state,
        lastHeatDate: cache.lastHeatDate ? new Date(`${cache.lastHeatDate}T00:00:00.000Z`) : null,
        expectedCalvingDate: cache.expectedCalvingDate ? new Date(`${cache.expectedCalvingDate}T00:00:00.000Z`) : null,
        dryOffDate: cache.dryOffDate ? new Date(`${cache.dryOffDate}T00:00:00.000Z`) : null,
        nextHeatDate: cache.nextHeatDate ? new Date(`${cache.nextHeatDate}T00:00:00.000Z`) : null,
      },
    });
  });
  for (let i = 0; i < updates.length; i += 100) await prisma.$transaction(updates.slice(i, i + 100));
  void iso;
  console.log(`  done in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
