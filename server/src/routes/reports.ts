import { Router } from 'express';
import ExcelJS from 'exceljs';
import {
  BREEDING_KIND_LABELS,
  CATEGORY_LABELS,
  COW_PURPOSE_LABELS,
  FLOCK_PURPOSE_LABELS,
  HEALTH_KIND_LABELS,
  ORIGIN_LABELS,
  SEX_LABELS,
  STATUS_LABELS,
  FLOCK_STATUS_LABELS,
  addDays,
  cowListQuerySchema,
  formatAge,
  isValidIsoDate,
  todayIso,
} from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, paramId, uid } from '../lib/http';
import { dateIn, dateOut } from '../lib/serialize';
import { buildCowWhere } from '../lib/cowFilters';
import { farmDaily } from '../lib/milkFarm';
import { buildCowReport, buildFlockReport } from '../lib/pdf/reports';
import { sq } from '@kopeja/shared';

export const reportsRouter = Router();

/** Sheet names and column headers of the Excel export (Albanian text lives in the central i18n files). */
const X = sq.common.report.xlsx;

function sendPdf(res: import('express').Response, built: { report: import('../lib/pdf/builder').Report; fileName: string }, download: boolean) {
  res.setHeader('Content-Type', 'application/pdf');
  const ascii = built.fileName.replace(/[^\x20-\x7e]/g, '_');
  res.setHeader('Content-Disposition', `${download ? 'attachment' : 'inline'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(built.fileName)}`);
  res.setHeader('Cache-Control', 'private, no-store');
  built.report.doc.pipe(res);
}

reportsRouter.get('/cow/:id/pdf', async (req, res) => {
  const built = await buildCowReport(uid(req), paramId(req));
  if (!built) throw new AppError(404, sq.errors.cows.notFound);
  sendPdf(res, built, req.query.download === '1');
});

reportsRouter.get('/flock/:id/pdf', async (req, res) => {
  const built = await buildFlockReport(uid(req), paramId(req));
  if (!built) throw new AppError(404, sq.errors.flocks.notFound);
  sendPdf(res, built, req.query.download === '1');
});

// ---------------------------------------------------------------- Excel export

const MAX_ROWS = 200_000;
const DATE_FMT = 'dd.mm.yyyy';

function addSheet(wb: ExcelJS.Workbook, name: string, columns: { header: string; key: string; width: number; date?: boolean; num?: string }[]) {
  const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = columns.map((c) => ({ header: c.header, key: c.key, width: c.width, style: c.date ? { numFmt: DATE_FMT } : c.num ? { numFmt: c.num } : {} }));
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  head.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4D36' } };
  head.alignment = { vertical: 'middle' };
  head.height = 22;
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return ws;
}

const asDate = (d: Date | null | undefined) => (d ? new Date(`${dateOut(d)}T00:00:00.000Z`) : null);

/**
 * Excel export. `sheets` = comma list of animals,vaccines,milk,eggs. The animal list uses the same
 * filters as the cow list (q, category, sex, breed, status, locationId); the other sheets use from/to.
 */
reportsRouter.get('/export.xlsx', async (req, res) => {
  const userId = uid(req);
  const today = todayIso();
  const to = typeof req.query.to === 'string' && isValidIsoDate(req.query.to) ? req.query.to : today;
  const from = typeof req.query.from === 'string' && isValidIsoDate(req.query.from) ? req.query.from : addDays(to, -29);
  if (from > to) throw new AppError(400, sq.errors.generic.invalidRange);
  if (addDays(from, 800) < to) throw new AppError(400, sq.errors.generic.rangeTooLong);
  const wanted = new Set(String(req.query.sheets ?? 'animals,vaccines,milk,eggs').split(',').map((s) => s.trim()));
  const cowQuery = cowListQuerySchema.parse({ ...req.query, status: req.query.status ?? 'ACTIVE' });
  const range = { gte: dateIn(from)!, lte: dateIn(to)! };

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Kopeja';
  wb.created = new Date();

  if (wanted.has('animals')) {
    const cows = await prisma.cow.findMany({
      where: buildCowWhere(userId, cowQuery),
      orderBy: { earTag: 'asc' },
      take: MAX_ROWS,
      include: { location: true, mother: { select: { earTag: true } }, father: { select: { earTag: true } } },
    });
    const ws = addSheet(wb, X.sheets.animals, [
      { header: X.cols.earTag, key: 'earTag', width: 18 },
      { header: X.cols.name, key: 'name', width: 16 },
      { header: X.cols.category, key: 'category', width: 13 },
      { header: X.cols.sex, key: 'sex', width: 11 },
      { header: X.cols.breed, key: 'breed', width: 18 },
      { header: X.cols.birthDate, key: 'dob', width: 14, date: true },
      { header: X.cols.age, key: 'age', width: 14 },
      { header: X.cols.stall, key: 'location', width: 16 },
      { header: X.cols.purpose, key: 'purpose', width: 11 },
      { header: X.cols.status, key: 'status', width: 11 },
      { header: X.cols.statusDate, key: 'statusDate', width: 14, date: true },
      { header: X.cols.salePrice, key: 'salePrice', width: 17, num: '#,##0.00' },
      { header: X.cols.origin, key: 'origin', width: 16 },
      { header: X.cols.mother, key: 'mother', width: 16 },
      { header: X.cols.father, key: 'father', width: 16 },
      { header: X.cols.registration, key: 'reg', width: 18 },
      { header: X.cols.notes, key: 'notes', width: 40 },
    ]);
    for (const c of cows) {
      ws.addRow({
        earTag: c.earTag, name: c.name, category: CATEGORY_LABELS[c.category], sex: SEX_LABELS[c.sex], breed: c.breed,
        dob: asDate(c.dateOfBirth), age: c.dateOfBirth ? formatAge(dateOut(c.dateOfBirth)) : null, location: c.location?.name,
        purpose: COW_PURPOSE_LABELS[c.purpose], status: STATUS_LABELS[c.status], statusDate: asDate(c.statusDate),
        salePrice: c.salePrice ? c.salePrice.toNumber() : null, origin: ORIGIN_LABELS[c.origin],
        mother: c.mother?.earTag ?? c.motherEarTag, father: c.father?.earTag ?? c.fatherEarTag, reg: c.registrationNumber, notes: c.notes,
      });
    }
    const flocks = await prisma.flock.findMany({ where: { userId }, orderBy: { name: 'asc' }, include: { location: true } });
    const wf = addSheet(wb, X.sheets.flocks, [
      { header: X.cols.name, key: 'name', width: 30 },
      { header: X.cols.breed, key: 'breed', width: 18 },
      { header: X.cols.purpose, key: 'purpose', width: 11 },
      { header: X.cols.acquiredDate, key: 'acquired', width: 14, date: true },
      { header: X.cols.startingCount, key: 'starting', width: 15 },
      { header: X.cols.currentCount, key: 'current', width: 14 },
      { header: X.cols.location, key: 'location', width: 16 },
      { header: X.cols.status, key: 'status', width: 12 },
    ]);
    for (const f of flocks) {
      wf.addRow({ name: f.name, breed: f.breed, purpose: FLOCK_PURPOSE_LABELS[f.purpose], acquired: asDate(f.acquiredDate), starting: f.startingCount, current: f.currentCount, location: f.location?.name, status: FLOCK_STATUS_LABELS[f.status] });
    }
  }

  if (wanted.has('vaccines')) {
    const records = await prisma.healthRecord.findMany({
      where: { userId, recordDate: range },
      orderBy: [{ recordDate: 'asc' }, { id: 'asc' }],
      take: MAX_ROWS,
      include: { cow: { select: { earTag: true, name: true } }, flock: { select: { name: true } } },
    });
    const label = (r: (typeof records)[number]) => (r.cow ? (r.cow.name ? `${r.cow.name} · ${r.cow.earTag}` : r.cow.earTag) : (r.flock?.name ?? ''));
    const wv = addSheet(wb, X.sheets.vaccines, [
      { header: X.cols.date, key: 'date', width: 12, date: true },
      { header: X.cols.animal, key: 'animal', width: 26 },
      { header: X.cols.vaccine, key: 'vaccine', width: 24 },
      { header: X.cols.dose, key: 'dose', width: 10 },
      { header: X.cols.batch, key: 'batch', width: 14 },
      { header: X.cols.vet, key: 'vet', width: 20 },
      { header: X.cols.nextDue, key: 'due', width: 14, date: true },
      { header: X.cols.cost, key: 'cost', width: 11, num: '#,##0.00' },
      { header: X.cols.notes, key: 'notes', width: 36 },
    ]);
    const wt = addSheet(wb, X.sheets.treatments, [
      { header: X.cols.date, key: 'date', width: 12, date: true },
      { header: X.cols.animal, key: 'animal', width: 26 },
      { header: X.cols.kind, key: 'kind', width: 20 },
      { header: X.cols.problem, key: 'diagnosis', width: 26 },
      { header: X.cols.treatment, key: 'treatment', width: 26 },
      { header: X.cols.medicine, key: 'medicine', width: 18 },
      { header: X.cols.dose, key: 'dose', width: 10 },
      { header: X.cols.vet, key: 'vet', width: 20 },
      { header: X.cols.milkUntil, key: 'milk', width: 20, date: true },
      { header: X.cols.eggsUntil, key: 'eggs', width: 20, date: true },
      { header: X.cols.meatUntil, key: 'meat', width: 19, date: true },
      { header: X.cols.cost, key: 'cost', width: 11, num: '#,##0.00' },
    ]);
    for (const r of records) {
      if (r.kind === 'VACCINATION') {
        wv.addRow({ date: asDate(r.recordDate), animal: label(r), vaccine: r.vaccineName, dose: r.dose, batch: r.batchNumber, vet: r.vetName, due: asDate(r.nextDueDate), cost: r.cost?.toNumber() ?? null, notes: r.notes });
      } else {
        wt.addRow({
          date: asDate(r.recordDate), animal: label(r), kind: HEALTH_KIND_LABELS[r.kind], diagnosis: r.diagnosis, treatment: r.treatment, medicine: r.medicine, dose: r.dose, vet: r.vetName,
          milk: asDate(r.withdrawalMilkUntil), eggs: asDate(r.withdrawalEggsUntil), meat: asDate(r.withdrawalMeatUntil), cost: r.cost?.toNumber() ?? null,
        });
      }
    }
  }

  if (wanted.has('milk')) {
    const entries = await prisma.milkEntry.findMany({
      where: { userId, entryDate: range },
      orderBy: [{ entryDate: 'asc' }, { cowId: 'asc' }],
      take: MAX_ROWS,
      include: { cow: { select: { earTag: true, name: true } } },
    });
    const wm = addSheet(wb, X.sheets.milk, [
      { header: X.cols.date, key: 'date', width: 12, date: true },
      { header: X.cols.earTag, key: 'earTag', width: 18 },
      { header: X.cols.cow, key: 'name', width: 16 },
      { header: X.cols.morning, key: 'morning', width: 13, num: '0.0' },
      { header: X.cols.evening, key: 'evening', width: 13, num: '0.0' },
      { header: X.cols.total, key: 'total', width: 13, num: '0.0' },
    ]);
    for (const e of entries) wm.addRow({ date: asDate(e.entryDate), earTag: e.cow.earTag, name: e.cow.name, morning: e.morningL?.toNumber() ?? null, evening: e.eveningL?.toNumber() ?? null, total: e.totalL.toNumber() });
    const farm = await farmDaily(userId, from, to);
    const wd = addSheet(wb, X.sheets.milkFarm, [
      { header: X.cols.date, key: 'date', width: 12, date: true },
      { header: X.cols.farmTotal, key: 'total', width: 19, num: '0.0' },
      { header: X.cols.source, key: 'source', width: 26 },
      { header: X.cols.cowsRecorded, key: 'cows', width: 20 },
    ]);
    for (const d of farm) wd.addRow({ date: new Date(`${d.date}T00:00:00.000Z`), total: d.totalL, source: X.sources[d.source], cows: d.cowsRecorded });
  }

  if (wanted.has('eggs')) {
    const entries = await prisma.eggEntry.findMany({
      where: { userId, entryDate: range },
      orderBy: [{ entryDate: 'asc' }, { flockId: 'asc' }],
      take: MAX_ROWS,
      include: { flock: { select: { name: true } } },
    });
    const we = addSheet(wb, X.sheets.eggs, [
      { header: X.cols.date, key: 'date', width: 12, date: true },
      { header: X.cols.flock, key: 'flock', width: 30 },
      { header: X.cols.eggs, key: 'total', width: 14 },
      { header: X.cols.broken, key: 'broken', width: 20 },
      { header: X.cols.hens, key: 'hens', width: 10 },
      { header: X.cols.rate, key: 'rate', width: 16, num: '0.0' },
    ]);
    for (const e of entries) we.addRow({ date: asDate(e.entryDate), flock: e.flock.name, total: e.eggsTotal, broken: e.eggsBroken, hens: e.hensCount, rate: e.hensCount ? Math.round((e.eggsTotal / e.hensCount) * 1000) / 10 : null });
  }

  if (wanted.has('breeding')) {
    const events = await prisma.breedingEvent.findMany({
      where: { userId, eventDate: range },
      orderBy: [{ eventDate: 'asc' }, { id: 'asc' }],
      take: MAX_ROWS,
      include: { cow: { select: { earTag: true, name: true } } },
    });
    const wb2 = addSheet(wb, X.sheets.breeding, [
      { header: X.cols.date, key: 'date', width: 12, date: true },
      { header: X.cols.cow, key: 'cow', width: 24 },
      { header: X.cols.event, key: 'kind', width: 18 },
      { header: X.cols.notes, key: 'notes', width: 40 },
    ]);
    for (const e of events) wb2.addRow({ date: asDate(e.eventDate), cow: e.cow.name ? `${e.cow.name} · ${e.cow.earTag}` : e.cow.earTag, kind: BREEDING_KIND_LABELS[e.kind], notes: e.notes });
  }

  if (wb.worksheets.length === 0) throw new AppError(400, sq.errors.reports.noSheets);
  const file = X.fileName(from, to);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${file}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  await wb.xlsx.write(res);
  res.end();
});
