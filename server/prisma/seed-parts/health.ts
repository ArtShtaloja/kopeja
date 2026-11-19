import crypto from 'node:crypto';
import sharp from 'sharp';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../src/db';
import { storeImage, storeRawFile } from '../../src/lib/files';
import { dateOf, minimalPdf, type SeedCtx } from './util';

const keyOf = (templateId: number | null, name: string) => (templateId ? `t:${templateId}` : `n:${name.trim().toLowerCase()}`);

function paperSvg(title: string, lines: string[]): string {
  const rows = lines.map((l, i) => `<text x="70" y="${210 + i * 46}" font-size="26" fill="#4a4a4a">${l}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200">
  <rect width="900" height="1200" fill="#f3efe4"/><rect x="40" y="40" width="820" height="1120" fill="#fffdf8" stroke="#c9b99a" stroke-width="3"/>
  <text x="70" y="120" font-size="42" font-weight="bold" fill="#1f4d36">${title}</text>
  <line x1="70" y1="150" x2="830" y2="150" stroke="#1f4d36" stroke-width="3"/>${rows}
  <rect x="580" y="900" width="240" height="140" fill="none" stroke="#b5532f" stroke-width="4"/><text x="610" y="980" font-size="30" fill="#b5532f">VULA</text></svg>`;
}

/** Vaccines (some overdue, some upcoming), a bulk vaccination, treatments (one under withdrawal) and papers. */
export async function seedHealth(ctx: SeedCtx): Promise<void> {
  const { userId } = ctx;

  const tpl = async (species: 'COW' | 'CHICKEN', name: string, repeatIntervalDays: number) =>
    (await prisma.vaccineTemplate.create({ data: { userId, species, name, repeatIntervalDays } })).id;
  const bvd = await tpl('COW', 'BVD', 365);
  const ibr = await tpl('COW', 'IBR', 180);
  const antraks = await tpl('COW', 'Antraks', 365);
  await tpl('COW', 'Pasteurelozë', 180);
  const newcastle = await tpl('CHICKEN', 'Newcastle (pseudopesta)', 90);
  const gumboro = await tpl('CHICKEN', 'Gumboro', 60);

  const cows = await prisma.cow.findMany({
    where: { userId, status: 'ACTIVE' },
    orderBy: { id: 'asc' },
    select: { id: true, name: true, category: true, locationId: true },
  });

  const vet = 'Dr. Besnik Krasniqi';
  const records: Prisma.HealthRecordCreateManyInput[] = [];
  const add = (r: {
    cowId?: number;
    flockId?: number;
    templateId: number | null;
    name: string;
    given: number; // days from today
    due: number | null;
    batch?: string;
    dose?: string;
    bulk?: string;
  }) =>
    records.push({
      userId,
      kind: 'VACCINATION',
      cowId: r.cowId ?? null,
      flockId: r.flockId ?? null,
      recordDate: dateOf(r.given),
      vaccineTemplateId: r.templateId,
      vaccineName: r.name,
      vaccineKey: keyOf(r.templateId, r.name),
      batchNumber: r.batch ?? null,
      dose: r.dose ?? '2 ml',
      vetName: vet,
      nextDueDate: r.due === null ? null : dateOf(r.due),
      cost: 4.5,
      bulkGroupId: r.bulk ?? null,
    });

  const dueOffsets = [-15, 5, 20, 120, 200, 300];
  cows.forEach((c, i) => {
    if (c.category === 'CALF') return;
    // Anthrax yearly: a mix of overdue / due soon / fine
    const due = dueOffsets[i % dueOffsets.length]!;
    add({ cowId: c.id, templateId: antraks, name: 'Antraks', given: due - 365, due, batch: 'ANT-2024-11' });
    // BVD: every 3rd cow has an old overdue dose that a newer dose replaces (so it is NOT overdue)
    if (i % 3 === 0) {
      add({ cowId: c.id, templateId: bvd, name: 'BVD', given: -500, due: -135, batch: 'BVD-0922' });
      add({ cowId: c.id, templateId: bvd, name: 'BVD', given: -120, due: 245, batch: 'BVD-0325' });
    } else if (i % 7 === 3) {
      add({ cowId: c.id, templateId: bvd, name: 'BVD', given: -400, due: -35, batch: 'BVD-0922' }); // truly overdue
    }
  });

  // Bulk vaccination: everyone in "Stalla 1" got IBR on the same day (one shared certificate file)
  const bulkGroup = crypto.randomUUID();
  const stall1 = ctx.locs.get('Stalla 1');
  const bulkCows = cows.filter((c) => c.locationId === stall1 && c.category !== 'CALF');
  for (const c of bulkCows) {
    add({ cowId: c.id, templateId: ibr, name: 'IBR', given: -60, due: 120, batch: 'IBR-2204', dose: '2 ml', bulk: bulkGroup });
  }

  // Chickens
  const [layers, broilers, local] = ctx.flockIds;
  add({ flockId: layers, templateId: newcastle, name: 'Newcastle (pseudopesta)', given: -100, due: -10, batch: 'NC-771' });
  add({ flockId: broilers, templateId: gumboro, name: 'Gumboro', given: -10, due: 20, batch: 'GB-102' });
  add({ flockId: local, templateId: newcastle, name: 'Newcastle (pseudopesta)', given: -80, due: 10, batch: 'NC-771' });

  await prisma.healthRecord.createMany({ data: records });

  // Treatments and vet visits
  const cowId = (name: string) => ctx.cows.get(name)!;
  await prisma.healthRecord.createMany({
    data: [
      {
        userId, kind: 'TREATMENT', cowId: cowId('Bardha'), recordDate: dateOf(-2),
        diagnosis: 'Mastit', treatment: 'Injeksion intramuskular çdo ditë', medicine: 'Penicilinë', dose: '10 ml', duration: '5 ditë',
        vetName: vet, cost: 45, notes: 'Qumështi nuk shitet gjatë karencës.',
        withdrawalMilkDays: 7, withdrawalMilkUntil: dateOf(5), withdrawalMeatDays: 14, withdrawalMeatUntil: dateOf(12),
      },
      {
        userId, kind: 'TREATMENT', cowId: cowId('Lulja'), recordDate: dateOf(-25),
        diagnosis: 'Çalim në këmbë', treatment: 'Pastrim dhe fashë', medicine: 'Antibiotik lokal', dose: '5 ml', duration: '3 ditë',
        vetName: vet, cost: 30, withdrawalMilkDays: 4, withdrawalMilkUntil: dateOf(-21),
      },
      {
        userId, kind: 'VET_VISIT', cowId: cowId('Rrezja'), recordDate: dateOf(-30),
        diagnosis: 'Kontroll rutinë para mbarësimit', vetName: vet, cost: 25, notes: 'Gjithçka në rregull.',
      },
      {
        userId, kind: 'TREATMENT', flockId: layers, recordDate: dateOf(-4),
        diagnosis: 'Koksidiozë', treatment: 'Në ujë, 5 ditë', medicine: 'Amprolium', dose: '1 g/litër', duration: '5 ditë',
        vetName: vet, cost: 18, withdrawalEggsDays: 7, withdrawalEggsUntil: dateOf(3), withdrawalMeatDays: 7, withdrawalMeatUntil: dateOf(3),
      },
    ],
  });

  // Papers. One PDF certificate shared by every bulk-vaccinated cow (one file, many rows).
  const certificate = await storeRawFile(userId, 'docs', minimalPdf('Certifikata e vaksinimit IBR - Stalla 1'), 'pdf');
  const bulkRecords = await prisma.healthRecord.findMany({ where: { userId, bulkGroupId: bulkGroup }, select: { id: true, cowId: true } });
  await prisma.document.createMany({
    data: bulkRecords.map((r) => ({
      userId, cowId: r.cowId, healthRecordId: r.id, title: 'Certifikata e vaksinimit IBR', docType: 'HEALTH' as const,
      originalName: 'certifikata-ibr.pdf', mime: 'application/pdf', sizeBytes: 900, path: certificate, thumbPath: null,
    })),
  });

  const passport = await storeImage(
    userId, 'docs',
    await sharp(Buffer.from(paperSvg('PASAPORTA E KAFSHES', ['Numri: XK-10420001', 'Emri: Kreshniku', 'Raca: Simental', 'Gjinia: Mashkull']))).png().toBuffer(),
  );
  await prisma.document.create({
    data: {
      userId, cowId: cowId('Kreshniku'), title: 'Pasaporta e kafshës', docType: 'PASSPORT', docDate: dateOf(-1100),
      originalName: 'pasaporta-kreshniku.jpg', mime: 'image/jpeg', sizeBytes: passport.size, path: passport.path, thumbPath: passport.thumbPath,
    },
  });
  const invoice = await storeRawFile(userId, 'docs', minimalPdf('Fature blerjeje - Luani'), 'pdf');
  await prisma.document.create({
    data: {
      userId, cowId: cowId('Luani'), title: 'Fatura e blerjes', docType: 'PURCHASE', docDate: dateOf(-400),
      originalName: 'fatura-luani.pdf', mime: 'application/pdf', sizeBytes: 900, path: invoice, thumbPath: null,
    },
  });
  const flockPaper = await storeImage(
    userId, 'docs',
    await sharp(Buffer.from(paperSvg('FLETE SHENDETESORE', ['Tufa: Kokoshnjarja 1', 'Newcastle - lot NC-771', 'Veterineri: Dr. Besnik Krasniqi']))).png().toBuffer(),
  );
  await prisma.document.create({
    data: {
      userId, flockId: layers, title: 'Fletë shëndetësore', docType: 'HEALTH', docDate: dateOf(-100),
      originalName: 'flete-shendetesore.jpg', mime: 'image/jpeg', sizeBytes: flockPaper.size, path: flockPaper.path, thumbPath: flockPaper.thumbPath,
    },
  });
}
