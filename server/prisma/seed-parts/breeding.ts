import type { BreedingKind, CalvingOutcome, CheckResult, InseminationType, Sex } from '@prisma/client';
import { prisma } from '../../src/db';
import { recomputeBreeding } from '../../src/lib/breeding';
import { dateOf, type SeedCtx } from './util';

interface Plan {
  cow: string;
  /** Days from today of the insemination that led to the current/last pregnancy */
  insem?: { day: number; type?: InseminationType; bull?: string; bullName?: string; semen?: string; tech?: string };
  check?: { day: number; result: CheckResult };
  heat?: number[];
  calving?: { day: number; outcome: CalvingOutcome; calves: { sex: Sex; profile?: string; alive?: boolean }[] };
}

/**
 * Breeding history so every state shows up: pregnant (calving soon, overdue, dry-off soon, already dry),
 * inseminated, not pregnant, in heat, heat expected, and recent calvings linked to the calves' profiles.
 */
export async function seedBreeding(ctx: SeedCtx): Promise<void> {
  const { userId } = ctx;
  const id = (name: string) => ctx.cows.get(name)!;

  const plans: Plan[] = [
    { cow: 'Bardha', insem: { day: -200, type: 'ARTIFICIAL', semen: 'HOL-7731', tech: 'Dr. Besnik Krasniqi' }, check: { day: -160, result: 'POSITIVE' } },
    { cow: 'Shpresa', insem: { day: -272, type: 'NATURAL', bull: 'Kreshniku' }, check: { day: -230, result: 'POSITIVE' } }, // calving in 11 days
    { cow: 'Zana', insem: { day: -285, type: 'ARTIFICIAL', semen: 'SIM-2210' }, check: { day: -245, result: 'POSITIVE' } }, // overdue by 2 days
    { cow: 'Mira', insem: { day: -225, type: 'ARTIFICIAL', semen: 'MON-0418' }, check: { day: -185, result: 'POSITIVE' } }, // dry since 2 days
    { cow: 'Rrezja', insem: { day: -216, type: 'NATURAL', bull: 'Luani' }, check: { day: -176, result: 'POSITIVE' } }, // dry-off in 7 days
    { cow: 'Hana', insem: { day: -20, type: 'ARTIFICIAL', semen: 'BUS-0099' } }, // inseminated, heat expected tomorrow
    { cow: 'Nora', insem: { day: -60, type: 'ARTIFICIAL', semen: 'BUS-0099' }, check: { day: -30, result: 'NEGATIVE' }, heat: [-8] },
    { cow: 'Pepa', heat: [-1] }, // in heat since yesterday
    {
      cow: 'Vjosa',
      insem: { day: -315, type: 'ARTIFICIAL', semen: 'MON-0418' },
      check: { day: -275, result: 'POSITIVE' },
      calving: { day: -32, outcome: 'NORMAL', calves: [{ sex: 'FEMALE', profile: 'Pika' }] },
      heat: [-19], // heat expected in 2 days
    },
    {
      cow: 'Lulja',
      insem: { day: -378, type: 'ARTIFICIAL', semen: 'HOL-7731' },
      check: { day: -338, result: 'POSITIVE' },
      calving: { day: -95, outcome: 'VET_ASSISTED', calves: [{ sex: 'FEMALE', profile: 'Lisi' }] },
    },
    {
      cow: 'Dardana',
      insem: { day: -343, type: 'NATURAL', bull: 'Kreshniku' },
      check: { day: -300, result: 'POSITIVE' },
      calving: { day: -60, outcome: 'NORMAL', calves: [{ sex: 'MALE', profile: 'Tigri' }] },
    },
    {
      cow: 'Flutura',
      insem: { day: -297, type: 'ARTIFICIAL', semen: 'BSW-5521' },
      check: { day: -255, result: 'POSITIVE' },
      calving: { day: -14, outcome: 'DIFFICULT', calves: [{ sex: 'MALE', profile: 'Kuqo' }] },
    },
    {
      cow: 'Ema',
      insem: { day: -288, type: 'ARTIFICIAL', semen: 'HOL-7731' },
      check: { day: -250, result: 'POSITIVE' },
      calving: { day: -5, outcome: 'NORMAL', calves: [{ sex: 'FEMALE', profile: 'Bora' }, { sex: 'MALE', alive: false }] },
    },
  ];

  const touched: number[] = [];
  for (const p of plans) {
    const cowId = id(p.cow);
    touched.push(cowId);
    const base = { userId, cowId };
    const ev = (kind: BreedingKind, day: number, extra: Record<string, unknown> = {}) =>
      prisma.breedingEvent.create({ data: { ...base, kind, eventDate: dateOf(day), ...extra } });

    let insemination: { id: number } | null = null;
    if (p.insem) {
      insemination = await ev('INSEMINATION', p.insem.day, {
        inseminationType: p.insem.type ?? 'ARTIFICIAL',
        bullId: p.insem.bull ? id(p.insem.bull) : null,
        bullName: p.insem.bullName ?? null,
        semenCode: p.insem.semen ?? null,
        technician: p.insem.type === 'ARTIFICIAL' ? (p.insem.tech ?? 'Dr. Besnik Krasniqi') : null,
        cost: p.insem.type === 'ARTIFICIAL' ? 25 : null,
      });
    }
    if (p.check) await ev('PREGNANCY_CHECK', p.check.day, { checkResult: p.check.result, inseminationId: insemination?.id ?? null });
    if (p.calving) {
      const calving = await ev('CALVING', p.calving.day, { calvingOutcome: p.calving.outcome, inseminationId: insemination?.id ?? null });
      for (const c of p.calving.calves) {
        await prisma.calf.create({
          data: { userId, calvingId: calving.id, sex: c.sex, bornAlive: c.alive ?? true, cowId: c.profile ? id(c.profile) : null },
        });
      }
    }
    for (const day of p.heat ?? []) await ev('HEAT', day, { notes: day === -1 ? 'Shenja të qarta ngrohjeje.' : null });
    await recomputeBreeding(prisma, userId, cowId);
  }
  void touched;
}
