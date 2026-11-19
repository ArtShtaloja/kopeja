import crypto from 'node:crypto';
import { Router } from 'express';
import { Prisma } from '@prisma/client';
import {
  bulkVaccinationSchema,
  healthListQuerySchema,
  healthRecordFormSchema,
  isValidIsoDate,
  parseMoney,
  todayIso,
  vaccineKey,
  withdrawalUntil,
  type BulkPreviewDTO,
  type BulkVaccinationResult,
  type HealthKind,
  type HealthRecordDTO,
  type HealthRecordFormValues,
  type HealthSummaryDTO,
} from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, paged, paramId, uid } from '../lib/http';
import { dateIn, dateOut, moneyOut, textIn } from '../lib/serialize';
import { removeStored, upload } from '../lib/files';
import { documentInclude, deleteDocumentRows, storeDocumentFile, titleFromFile, toDocumentDTO } from '../lib/documents';
import { activeWithdrawals, animalRefs, dueVaccines } from '../lib/healthQueries';
import { sq } from '@kopeja/shared';

export const healthRouter = Router();

const recordInclude = { documents: { include: documentInclude, orderBy: { id: 'asc' } } } satisfies Prisma.HealthRecordInclude;
type RecordRow = Prisma.HealthRecordGetPayload<{ include: typeof recordInclude }>;

async function toDTOs(userId: number, rows: RecordRow[]): Promise<HealthRecordDTO[]> {
  const refs = await animalRefs(
    userId,
    rows.flatMap((r) => (r.cowId ? [r.cowId] : [])),
    rows.flatMap((r) => (r.flockId ? [r.flockId] : [])),
  );
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    animal: (r.cowId ? refs.cows.get(r.cowId) : refs.flocks.get(r.flockId!))!,
    recordDate: dateOut(r.recordDate)!,
    vaccineTemplateId: r.vaccineTemplateId,
    vaccineName: r.vaccineName,
    batchNumber: r.batchNumber,
    nextDueDate: dateOut(r.nextDueDate),
    dose: r.dose,
    vetName: r.vetName,
    cost: moneyOut(r.cost),
    notes: r.notes,
    diagnosis: r.diagnosis,
    treatment: r.treatment,
    medicine: r.medicine,
    duration: r.duration,
    withdrawalMilkDays: r.withdrawalMilkDays,
    withdrawalEggsDays: r.withdrawalEggsDays,
    withdrawalMeatDays: r.withdrawalMeatDays,
    withdrawalMilkUntil: dateOut(r.withdrawalMilkUntil),
    withdrawalEggsUntil: dateOut(r.withdrawalEggsUntil),
    withdrawalMeatUntil: dateOut(r.withdrawalMeatUntil),
    bulkGroupId: r.bulkGroupId,
    documents: r.documents.map(toDocumentDTO),
    createdAt: r.createdAt.toISOString(),
  }));
}

async function loadRecord(userId: number, id: number): Promise<HealthRecordDTO> {
  const row = await prisma.healthRecord.findFirst({ where: { id, userId }, include: recordInclude });
  if (!row) throw new AppError(404, sq.errors.generic.recordNotFound);
  return (await toDTOs(userId, [row]))[0]!;
}

/** Checks the animal belongs to the user and returns its species. */
async function loadAnimal(userId: number, cowId: number | null, flockId: number | null) {
  if (cowId) {
    const cow = await prisma.cow.findFirst({ where: { id: cowId, userId }, select: { id: true } });
    if (!cow) throw new AppError(400, sq.errors.health.animalNotFoundCow, { cowId: sq.errors.health.animalNotFoundCowField });
    return 'COW' as const;
  }
  const flock = await prisma.flock.findFirst({ where: { id: flockId!, userId }, select: { id: true } });
  if (!flock) throw new AppError(400, sq.errors.health.animalNotFoundFlock, { cowId: sq.errors.health.animalNotFoundFlockField });
  return 'CHICKEN' as const;
}

/** Makes sure a chosen template belongs to the user and fits the animal (cow vaccines for cows, etc.). */
async function checkTemplate(userId: number, templateId: number | null, species: 'COW' | 'CHICKEN') {
  if (!templateId) return;
  const t = await prisma.vaccineTemplate.findFirst({ where: { id: templateId, userId } });
  if (!t) throw new AppError(400, sq.errors.health.vaccineNotFound, { vaccineTemplateId: sq.errors.health.vaccineNotFoundField });
  if (t.species !== species) {
    throw new AppError(400, sq.errors.health.vaccineWrongSpecies, {
      vaccineTemplateId: species === 'COW' ? sq.errors.health.vaccineForChickensField : sq.errors.health.vaccineForCowsField,
    });
  }
}

/** Builds the columns for one record, keeping only the fields that make sense for its kind and animal. */
function buildData(input: HealthRecordFormValues, isCow: boolean) {
  const isVaccine = input.kind === 'VACCINATION';
  const days = (v: number | null, allowed: boolean) => (!isVaccine && allowed && v ? v : null);
  const milkDays = days(input.withdrawalMilkDays, isCow);
  const eggsDays = days(input.withdrawalEggsDays, !isCow);
  const meatDays = days(input.withdrawalMeatDays, true);
  const until = (d: number | null) => {
    const iso = withdrawalUntil(input.recordDate, d);
    return iso ? dateIn(iso) : null;
  };
  return {
    kind: input.kind as HealthKind,
    recordDate: dateIn(input.recordDate)!,
    vaccineTemplateId: isVaccine ? input.vaccineTemplateId : null,
    vaccineName: isVaccine ? textIn(input.vaccineName) : null,
    vaccineKey: isVaccine ? vaccineKey(input.vaccineTemplateId, input.vaccineName) : null,
    batchNumber: isVaccine ? textIn(input.batchNumber) : null,
    nextDueDate: isVaccine ? dateIn(input.nextDueDate) : null,
    dose: textIn(input.dose),
    vetName: textIn(input.vetName),
    cost: parseMoney(input.cost),
    notes: textIn(input.notes),
    diagnosis: isVaccine ? null : textIn(input.diagnosis),
    treatment: isVaccine ? null : textIn(input.treatment),
    medicine: isVaccine ? null : textIn(input.medicine),
    duration: isVaccine ? null : textIn(input.duration),
    withdrawalMilkDays: milkDays,
    withdrawalEggsDays: eggsDays,
    withdrawalMeatDays: meatDays,
    withdrawalMilkUntil: until(milkDays),
    withdrawalEggsUntil: until(eggsDays),
    withdrawalMeatUntil: until(meatDays),
  };
}

// ---------------------------------------------------------------- list + summary

healthRouter.get('/', async (req, res) => {
  const userId = uid(req);
  const q = healthListQuerySchema.parse(req.query);
  const where: Prisma.HealthRecordWhereInput = { userId };
  if (q.from && isValidIsoDate(q.from)) where.recordDate = { gte: dateIn(q.from)! };
  if (q.to && isValidIsoDate(q.to)) where.recordDate = { ...(where.recordDate as object), lte: dateIn(q.to)! };
  if (q.animal === 'cow') where.cowId = { not: null };
  if (q.animal === 'flock') where.flockId = { not: null };
  if (q.cowId) where.cowId = q.cowId;
  if (q.flockId) where.flockId = q.flockId;
  if (q.kind) where.kind = q.kind;
  if (q.vet) where.vetName = { contains: q.vet };
  if (q.q) {
    where.OR = [
      { vaccineName: { contains: q.q } },
      { diagnosis: { contains: q.q } },
      { medicine: { contains: q.q } },
      { treatment: { contains: q.q } },
    ];
  }
  const [total, rows] = await prisma.$transaction([
    prisma.healthRecord.count({ where }),
    prisma.healthRecord.findMany({
      where,
      include: recordInclude,
      orderBy: [{ recordDate: 'desc' }, { id: 'desc' }],
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
  ]);
  res.json(paged(await toDTOs(userId, rows), total, q.page, q.pageSize));
});

healthRouter.get('/summary', async (req, res) => {
  const userId = uid(req);
  const today = todayIso();
  const [due, withdrawals] = await Promise.all([dueVaccines(userId, today, 30), activeWithdrawals(userId, today)]);
  const overdue = due.items.filter((i) => i.daysUntil < 0);
  const upcoming = due.items.filter((i) => i.daysUntil >= 0);
  const body: HealthSummaryDTO = {
    overdue,
    upcoming,
    withdrawals: withdrawals.items,
    counts: { overdue: overdue.length, upcoming: upcoming.length, withdrawals: withdrawals.total },
  };
  res.json(body);
});

/** Vet names used so far, for the filter dropdown. */
healthRouter.get('/vets', async (req, res) => {
  const rows = await prisma.healthRecord.findMany({
    where: { userId: uid(req), vetName: { not: null } },
    select: { vetName: true },
    distinct: ['vetName'],
    orderBy: { vetName: 'asc' },
    take: 200,
  });
  res.json(rows.map((r) => r.vetName!));
});

// ---------------------------------------------------------------- create / read / update / delete

healthRouter.post('/', async (req, res) => {
  const userId = uid(req);
  const input = healthRecordFormSchema.parse(req.body);
  const species = await loadAnimal(userId, input.cowId, input.flockId);
  if (input.kind === 'VACCINATION') await checkTemplate(userId, input.vaccineTemplateId, species);
  const created = await prisma.healthRecord.create({
    data: { ...buildData(input, species === 'COW'), userId, cowId: input.cowId, flockId: input.flockId },
  });
  res.status(201).json(await loadRecord(userId, created.id));
});

// ---- bulk vaccination (static routes first, before "/:id")

async function resolveBulkCows(userId: number, input: ReturnType<typeof bulkVaccinationSchema.parse>) {
  const base: Prisma.CowWhereInput = { userId };
  if (input.mode === 'IDS') base.id = { in: input.cowIds };
  else if (input.mode === 'CATEGORY') base.category = input.category!;
  else base.locationId = input.locationId!;
  const all = await prisma.cow.findMany({ where: base, select: { id: true, status: true } });
  const active = all.filter((c) => c.status === 'ACTIVE').map((c) => c.id);
  // Inactive animals (sold, dead, slaughtered) are never vaccinated in bulk.
  return { ids: active, skippedInactive: all.length - active.length + (input.mode === 'IDS' ? input.cowIds.length - all.length : 0) };
}

healthRouter.post('/bulk/preview', async (req, res) => {
  const userId = uid(req);
  // Only the selection part is needed here
  const body = req.body as Record<string, unknown>;
  const sel = bulkVaccinationSchema.parse({
    recordDate: todayIso(),
    vaccineName: 'x',
    batchNumber: '',
    nextDueDate: '',
    dose: '',
    vetName: '',
    cost: '',
    notes: '',
    vaccineTemplateId: null,
    cowIds: [],
    category: null,
    locationId: null,
    ...body,
  });
  const { ids, skippedInactive } = await resolveBulkCows(userId, sel);
  const out: BulkPreviewDTO = { count: ids.length, skippedInactive };
  res.json(out);
});

healthRouter.post('/bulk', async (req, res) => {
  const userId = uid(req);
  const input = bulkVaccinationSchema.parse(req.body);
  await checkTemplate(userId, input.vaccineTemplateId, 'COW');
  const { ids } = await resolveBulkCows(userId, input);
  if (!ids.length) throw new AppError(400, sq.errors.health.noActiveCows);

  const groupId = crypto.randomUUID();
  const data = buildData(
    { ...input, kind: 'VACCINATION', cowId: null, flockId: null, diagnosis: '', treatment: '', medicine: '', duration: '', withdrawalMilkDays: null, withdrawalEggsDays: null, withdrawalMeatDays: null },
    true,
  );
  // One transaction: either every cow gets the record or none does.
  await prisma.$transaction(async (tx) => {
    await tx.healthRecord.createMany({ data: ids.map((cowId) => ({ ...data, userId, cowId, bulkGroupId: groupId })) });
  });
  const out: BulkVaccinationResult = { groupId, count: ids.length };
  res.status(201).json(out);
});

/**
 * Documents for a bulk vaccination: the file is stored once, and every cow's record gets its own
 * documents row pointing at that same file, so it shows on each cow's Dokumentet tab.
 */
healthRouter.post('/bulk/:groupId/documents', upload.array('files', 10), async (req, res) => {
  const userId = uid(req);
  const groupId = String(req.params.groupId);
  const files = (req.files ?? []) as Express.Multer.File[];
  if (!files.length) throw new AppError(400, sq.errors.files.chooseFile);
  const records = await prisma.healthRecord.findMany({
    where: { userId, bulkGroupId: groupId },
    select: { id: true, cowId: true },
  });
  if (!records.length) throw new AppError(404, sq.errors.health.bulkNotFound);

  const stored = [];
  try {
    for (const f of files) stored.push(await storeDocumentFile(userId, f));
  } catch (err) {
    for (const s of stored) await removeStored(s.path, s.thumbPath);
    throw err;
  }
  await prisma.document.createMany({
    data: stored.flatMap((s) =>
      records.map((r) => ({
        userId,
        cowId: r.cowId,
        healthRecordId: r.id,
        title: titleFromFile(s.originalName),
        docType: 'HEALTH' as const,
        originalName: s.originalName,
        mime: s.mime,
        sizeBytes: s.sizeBytes,
        path: s.path,
        thumbPath: s.thumbPath,
      })),
    ),
  });
  res.status(201).json({ records: records.length, files: stored.length });
});

healthRouter.get('/:id', async (req, res) => {
  res.json(await loadRecord(uid(req), paramId(req)));
});

healthRouter.put('/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = healthRecordFormSchema.parse(req.body);
  const existing = await prisma.healthRecord.findFirst({ where: { id, userId } });
  if (!existing) throw new AppError(404, sq.errors.generic.recordNotFound);
  // The animal of a record cannot be changed: delete and add a new record instead.
  if (existing.cowId !== input.cowId || existing.flockId !== input.flockId) {
    throw new AppError(400, sq.errors.health.animalLocked);
  }
  const species = existing.cowId ? 'COW' : 'CHICKEN';
  if (input.kind === 'VACCINATION') await checkTemplate(userId, input.vaccineTemplateId, species);
  await prisma.healthRecord.update({ where: { id }, data: buildData(input, species === 'COW') });
  res.json(await loadRecord(userId, id));
});

healthRouter.delete('/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const existing = await prisma.healthRecord.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) throw new AppError(404, sq.errors.generic.recordNotFound);
  await deleteDocumentRows(userId, { healthRecordId: id }); // removes files nobody else uses
  await prisma.healthRecord.delete({ where: { id } });
  res.json({ ok: true });
});

healthRouter.post('/:id/documents', upload.array('files', 10), async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const files = (req.files ?? []) as Express.Multer.File[];
  if (!files.length) throw new AppError(400, sq.errors.files.chooseFile);
  const record = await prisma.healthRecord.findFirst({ where: { id, userId }, select: { id: true, cowId: true, flockId: true } });
  if (!record) throw new AppError(404, sq.errors.generic.recordNotFound);

  const stored = [];
  try {
    for (const f of files) stored.push(await storeDocumentFile(userId, f));
  } catch (err) {
    for (const s of stored) await removeStored(s.path, s.thumbPath);
    throw err;
  }
  await prisma.document.createMany({
    data: stored.map((s) => ({
      userId,
      cowId: record.cowId,
      flockId: record.flockId,
      healthRecordId: id,
      title: titleFromFile(s.originalName),
      docType: 'HEALTH' as const,
      originalName: s.originalName,
      mime: s.mime,
      sizeBytes: s.sizeBytes,
      path: s.path,
      thumbPath: s.thumbPath,
    })),
  });
  res.status(201).json(await loadRecord(userId, id));
});
