import fs from 'node:fs/promises';
import sharp from 'sharp';
import {
  sq,
  BREEDING_KIND_LABELS,
  CALVING_OUTCOME_LABELS,
  CATEGORY_LABELS,
  CHECK_RESULT_LABELS,
  COW_PURPOSE_LABELS,
  FLOCK_PURPOSE_LABELS,
  HEALTH_KIND_LABELS,
  INSEMINATION_TYPE_LABELS,
  ORIGIN_LABELS,
  SEX_LABELS,
  STATUS_LABELS,
  FLOCK_STATUS_LABELS,
  addDays,
  diffDays,
  formatAge,
  formatDate,
  formatMoney,
  formatNumber,
  todayIso,
} from '@kopeja/shared';
import { prisma } from '../../db';
import { absoluteUploadPath } from '../files';
import { dateOut } from '../serialize';
import { Report, COLORS } from './builder';

/** Albanian text of the PDF reports (central i18n files). */
const P = sq.common.report.pdf;

const kg = (n: number | { toNumber(): number } | null | undefined) =>
  n === null || n === undefined ? null : `${(typeof n === 'number' ? n : n.toNumber()).toLocaleString('de-DE', { maximumFractionDigits: 1 })} kg`;

async function photoBuffer(relPath: string | null | undefined): Promise<Buffer | null> {
  if (!relPath) return null;
  try {
    const raw = await fs.readFile(absoluteUploadPath(relPath));
    return await sharp(raw).resize(300, 300, { fit: 'cover' }).jpeg({ quality: 80 }).toBuffer();
  } catch {
    return null;
  }
}

/** Full record of one cow: info, main photo, vaccines, treatments, breeding, weight, milk summary. */
export async function buildCowReport(userId: number, cowId: number): Promise<{ report: Report; fileName: string } | null> {
  const [user, cow] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.cow.findFirst({
      where: { id: cowId, userId },
      include: {
        location: true,
        mother: { select: { earTag: true, name: true } },
        father: { select: { earTag: true, name: true } },
        photos: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: 1 },
      },
    }),
  ]);
  if (!cow) return null;
  const [health, breeding, weights, milk] = await Promise.all([
    prisma.healthRecord.findMany({ where: { userId, cowId }, orderBy: [{ recordDate: 'desc' }, { id: 'desc' }] }),
    prisma.breedingEvent.findMany({
      where: { userId, cowId },
      include: { calves: { include: { cow: { select: { earTag: true } } } }, bull: { select: { earTag: true, name: true } } },
      orderBy: [{ eventDate: 'desc' }, { id: 'desc' }],
    }),
    prisma.weightEntry.findMany({ where: { userId, cowId }, orderBy: [{ weighDate: 'asc' }, { id: 'asc' }] }),
    prisma.milkEntry.aggregate({
      where: { userId, cowId, entryDate: { gte: new Date(`${addDays(todayIso(), -29)}T00:00:00.000Z`) } },
      _avg: { totalL: true },
      _max: { totalL: true },
      _count: { _all: true },
    }),
  ]);

  const title = cow.name ? `${cow.name} · ${cow.earTag}` : cow.earTag;
  const report = new Report(P.title(title), user.farmName);
  const { doc } = report;
  report.header(P.cowSubtitle(title));

  // Photo + headline
  const photo = await photoBuffer(cow.photos[0]?.path);
  const top = doc.y;
  if (photo) doc.image(photo, 48, top, { width: 110, height: 110 });
  const textX = photo ? 176 : 48;
  doc.font('Sans-Bold').fontSize(20).fillColor(COLORS.green).text(cow.name || cow.earTag, textX, top, { width: report.width - (textX - 48) });
  doc.font('Sans').fontSize(11).fillColor(COLORS.muted).text(
    `${cow.earTag}${cow.earTagIsTemporary ? P.temporaryTag : ''} · ${CATEGORY_LABELS[cow.category]} · ${SEX_LABELS[cow.sex]} · ${STATUS_LABELS[cow.status]}`,
    textX,
    doc.y + 2,
    { width: report.width - (textX - 48) },
  );
  doc.y = Math.max(doc.y + 10, top + (photo ? 120 : 0));
  doc.x = 48;

  report.title1(P.sections.data);
  report.facts([
    [P.fields.earTag, cow.earTag],
    [P.fields.name, cow.name],
    [P.fields.category, CATEGORY_LABELS[cow.category]],
    [P.fields.sex, SEX_LABELS[cow.sex]],
    [P.fields.breed, cow.breed],
    [P.fields.birthDate, cow.dateOfBirth ? `${formatDate(dateOut(cow.dateOfBirth))} (${formatAge(dateOut(cow.dateOfBirth))})` : null],
    [P.fields.purpose, COW_PURPOSE_LABELS[cow.purpose]],
    [P.fields.location, cow.location?.name],
    [P.fields.color, cow.colorMarkings],
    [P.fields.origin, ORIGIN_LABELS[cow.origin]],
    [P.fields.mother, cow.mother ? `${cow.mother.name ?? ''} ${cow.mother.earTag}`.trim() : cow.motherEarTag],
    [P.fields.father, cow.father ? `${cow.father.name ?? ''} ${cow.father.earTag}`.trim() : cow.fatherEarTag],
    [P.fields.registration, cow.registrationNumber],
    [P.fields.status, cow.status === 'ACTIVE' ? STATUS_LABELS.ACTIVE : `${STATUS_LABELS[cow.status]} (${formatDate(dateOut(cow.statusDate))})`],
  ]);
  if (cow.origin === 'BOUGHT') {
    report.facts([
      [P.fields.purchaseDate, cow.purchaseDate ? formatDate(dateOut(cow.purchaseDate)) : null],
      [P.fields.seller, cow.seller],
      [P.fields.purchasePrice, cow.purchasePrice ? formatMoney(cow.purchasePrice.toNumber()) : null],
    ], 48, report.width, 3);
  }
  if (cow.notes) {
    report.note(P.notes(cow.notes));
  }

  const vaccines = health.filter((h) => h.kind === 'VACCINATION');
  report.title1(P.sections.vaccines);
  if (vaccines.length) {
    report.table(
      [
        { header: P.columns.date, width: 62 },
        { header: P.columns.vaccine, width: 110 },
        { header: P.columns.dose, width: 50 },
        { header: P.columns.batch, width: 70 },
        { header: P.columns.vet, width: 90 },
        { header: P.columns.nextDue, width: 72 },
      ],
      vaccines.map((v) => [formatDate(dateOut(v.recordDate)), v.vaccineName, v.dose, v.batchNumber, v.vetName, v.nextDueDate ? formatDate(dateOut(v.nextDueDate)) : null]),
    );
  } else report.empty(P.empty.vaccines);

  const treatments = health.filter((h) => h.kind !== 'VACCINATION');
  report.title1(P.sections.treatments);
  if (treatments.length) {
    report.table(
      [
        { header: P.columns.date, width: 58 },
        { header: P.columns.kind, width: 62 },
        { header: P.columns.problem, width: 130 },
        { header: P.columns.medicine, width: 90 },
        { header: P.columns.vet, width: 70 },
        { header: P.columns.withdrawal, width: 90 },
      ],
      treatments.map((t) => [
        formatDate(dateOut(t.recordDate)),
        HEALTH_KIND_LABELS[t.kind],
        [t.diagnosis, t.treatment].filter(Boolean).join(' – '),
        [t.medicine, t.dose].filter(Boolean).join(' · '),
        t.vetName,
        [t.withdrawalMilkUntil && P.words.milkUntil(formatDate(dateOut(t.withdrawalMilkUntil))), t.withdrawalMeatUntil && P.words.meatUntil(formatDate(dateOut(t.withdrawalMeatUntil)))].filter(Boolean).join('; '),
      ]),
    );
  } else report.empty(P.empty.treatments);

  if (cow.sex === 'FEMALE') {
    report.title1(P.sections.breeding);
    if (breeding.length) {
      report.table(
        [
          { header: P.columns.date, width: 62 },
          { header: P.columns.event, width: 90 },
          { header: P.columns.details, width: 300 },
        ],
        breeding.map((b) => [
          formatDate(dateOut(b.eventDate)),
          BREEDING_KIND_LABELS[b.kind],
          [
            b.inseminationType && INSEMINATION_TYPE_LABELS[b.inseminationType],
            b.bull && P.words.bull(b.bull.name ?? b.bull.earTag),
            b.bullName && P.words.bull(b.bullName),
            b.semenCode && P.words.semen(b.semenCode),
            b.technician && P.words.technician(b.technician),
            b.checkResult && P.words.pregnancyCheck(CHECK_RESULT_LABELS[b.checkResult].toLowerCase()),
            b.calvingOutcome && P.words.calving(CALVING_OUTCOME_LABELS[b.calvingOutcome].toLowerCase()),
            b.calves.length &&
              P.words.calves(
                b.calves.length,
                b.calves
                  .map((c) => `${c.sex === 'FEMALE' ? P.words.female : P.words.male}${c.bornAlive ? '' : `, ${P.words.stillborn}`}${c.cow ? ` ${c.cow.earTag}` : ''}`)
                  .join('; '),
              ),
            b.notes,
          ]
            .filter(Boolean)
            .join(' · '),
        ]),
      );
    } else report.empty(P.empty.breeding);
  }

  report.title1(P.sections.weight);
  if (weights.length) {
    report.table(
      [
        { header: P.columns.date, width: 70 },
        { header: P.columns.weight, width: 80, align: 'right' },
        { header: P.columns.estimated, width: 80 },
        { header: P.columns.gain, width: 100, align: 'right' },
      ],
      weights.map((w, i) => {
        const prev = weights[i - 1];
        const days = prev ? diffDays(dateOut(prev.weighDate)!, dateOut(w.weighDate)!) : 0;
        const gain = prev && days > 0 ? ((w.weightKg.toNumber() - prev.weightKg.toNumber()) / days).toLocaleString('de-DE', { maximumFractionDigits: 2, signDisplay: 'always' }) : null;
        return [formatDate(dateOut(w.weighDate)), kg(w.weightKg), w.isEstimated ? P.words.yes : P.words.no, gain];
      }),
    );
  } else report.empty(P.empty.weight);

  if (cow.sex === 'FEMALE' && (cow.purpose === 'MILK' || cow.purpose === 'BOTH')) {
    report.title1(P.sections.milk30);
    if (milk._count._all) {
      report.facts([
        [P.fields.entries, formatNumber(milk._count._all)],
        [P.fields.averageDaily, `${(milk._avg.totalL?.toNumber() ?? 0).toLocaleString('de-DE', { maximumFractionDigits: 1 })} L`],
        [P.fields.bestDay, `${(milk._max.totalL?.toNumber() ?? 0).toLocaleString('de-DE', { maximumFractionDigits: 1 })} L`],
      ], 48, report.width, 3);
    } else report.empty(P.empty.milk);
  }

  report.finish();
  return { report, fileName: P.fileName.cow(cow.earTag.replace(/[^\w-]+/g, '_')) };
}

/** Record of a flock: info, mortality, vaccines, treatments, egg summary. */
export async function buildFlockReport(userId: number, flockId: number): Promise<{ report: Report; fileName: string } | null> {
  const [user, flock] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.flock.findFirst({ where: { id: flockId, userId }, include: { location: true, mortality: { orderBy: [{ date: 'desc' }, { id: 'desc' }] } } }),
  ]);
  if (!flock) return null;
  const [health, eggs] = await Promise.all([
    prisma.healthRecord.findMany({ where: { userId, flockId }, orderBy: [{ recordDate: 'desc' }, { id: 'desc' }] }),
    prisma.eggEntry.findMany({ where: { userId, flockId, entryDate: { gte: new Date(`${addDays(todayIso(), -29)}T00:00:00.000Z`) } } }),
  ]);
  const report = new Report(P.title(flock.name), user.farmName);
  const { doc } = report;
  report.header(P.flockSubtitle(flock.name));
  const photo = await photoBuffer(flock.photoPath);
  const top = doc.y;
  if (photo) doc.image(photo, 48, top, { width: 110, height: 110 });
  const textX = photo ? 176 : 48;
  doc.font('Sans-Bold').fontSize(20).fillColor(COLORS.green).text(flock.name, textX, top, { width: report.width - (textX - 48) });
  doc.font('Sans').fontSize(11).fillColor(COLORS.muted).text(`${FLOCK_PURPOSE_LABELS[flock.purpose]} · ${FLOCK_STATUS_LABELS[flock.status]}`, textX, doc.y + 2);
  doc.y = Math.max(doc.y + 10, top + (photo ? 120 : 0));
  doc.x = 48;

  report.title1(P.sections.data);
  report.facts([
    [P.fields.breed, flock.breed],
    [P.fields.purpose, FLOCK_PURPOSE_LABELS[flock.purpose]],
    [P.fields.acquiredDate, flock.acquiredDate ? formatDate(dateOut(flock.acquiredDate)) : null],
    [P.fields.startingCount, formatNumber(flock.startingCount)],
    [P.fields.currentCount, formatNumber(flock.currentCount)],
    [P.fields.flockLocation, flock.location?.name],
  ]);
  if (flock.notes) report.note(P.notes(flock.notes));

  report.title1(P.sections.mortality);
  if (flock.mortality.length) {
    report.table(
      [{ header: P.columns.date, width: 80 }, { header: P.columns.hens, width: 60, align: 'right' }, { header: P.columns.reason, width: 280 }],
      flock.mortality.map((m) => [formatDate(dateOut(m.date)), m.count, m.cause]),
    );
  } else report.empty(P.empty.mortality);

  report.title1(P.sections.health);
  if (health.length) {
    report.table(
      [{ header: P.columns.date, width: 62 }, { header: P.columns.kind, width: 70 }, { header: P.columns.details, width: 190 }, { header: P.columns.vet, width: 80 }, { header: P.columns.dueOrWithdrawal, width: 100 }],
      health.map((h) => [
        formatDate(dateOut(h.recordDate)),
        HEALTH_KIND_LABELS[h.kind],
        h.kind === 'VACCINATION' ? [h.vaccineName, h.dose, h.batchNumber && P.words.batch(h.batchNumber)].filter(Boolean).join(' · ') : [h.diagnosis, h.medicine, h.dose].filter(Boolean).join(' · '),
        h.vetName,
        h.kind === 'VACCINATION' ? (h.nextDueDate ? P.words.until(formatDate(dateOut(h.nextDueDate))) : null) : [h.withdrawalEggsUntil && P.words.eggsUntil(formatDate(dateOut(h.withdrawalEggsUntil))), h.withdrawalMeatUntil && P.words.meatUntil(formatDate(dateOut(h.withdrawalMeatUntil)))].filter(Boolean).join('; '),
      ]),
    );
  } else report.empty(P.empty.health);

  if (flock.purpose === 'EGGS' || flock.purpose === 'BOTH') {
    report.title1(P.sections.eggs30);
    if (eggs.length) {
      const total = eggs.reduce((s, e) => s + e.eggsTotal, 0);
      const broken = eggs.reduce((s, e) => s + e.eggsBroken, 0);
      const rate = eggs.reduce((s, e) => s + (e.hensCount ? e.eggsTotal / e.hensCount : 0), 0) / eggs.length;
      report.facts([
        [P.fields.eggsTotal, formatNumber(total)],
        [P.fields.eggsBroken, formatNumber(broken)],
        [P.fields.averageRate, `${(rate * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`],
      ], 48, report.width, 3);
    } else report.empty(P.empty.eggs);
  }
  report.finish();
  return { report, fileName: P.fileName.flock(flock.id) };
}
