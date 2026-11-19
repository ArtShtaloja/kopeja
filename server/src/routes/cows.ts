import { Router } from 'express';
import { Prisma } from '@prisma/client';
import {
  MAX_PHOTOS_PER_COW,
  cowFormSchema,
  cowListQuerySchema,
  cowLookupQuerySchema,
  cowStatusSchema,
  parseMoney,
  type CowDetail,
  type CowEventDTO,
  type CowListItem,
  type CowLookupItem,
  type CowPhotoDTO,
  type CowFormValues,
  type FamilyDTO,
  type FamilyMember,
  todayIso,
} from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, paged, paramId, uid } from '../lib/http';
import { dateIn, dateOut, moneyOut, textIn, todayDate } from '../lib/serialize';
import { removeStored, storeImage, upload } from '../lib/files';
import { cowHealthBadges } from '../lib/healthQueries';
import { endAssignments } from '../lib/feeding';
import { cacheFromCow, toBreedingStatusDTO } from '../lib/breeding';
import { buildCowWhere } from '../lib/cowFilters';
import { documentUpload, listAnimalDocuments, uploadAnimalDocuments } from './documents';
import { sq } from '@kopeja/shared';

export const cowsRouter = Router();

const detailInclude = {
  location: { select: { id: true, name: true } },
  mother: { select: { id: true, earTag: true, name: true } },
  father: { select: { id: true, earTag: true, name: true } },
  photos: { select: { id: true, sortOrder: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.CowInclude;
type CowWithDetail = Prisma.CowGetPayload<{ include: typeof detailInclude }>;

function toDetail(c: CowWithDetail, badges: { withdrawalMilkUntil: string | null; withdrawalMeatUntil: string | null; vaccineOverdue: boolean }): CowDetail {
  const breeding = c.sex === 'FEMALE' ? toBreedingStatusDTO(cacheFromCow(c)) : null;
  return {
    ...badges,
    breeding,
    breedingStatus: c.status === 'ACTIVE' ? (breeding?.displayStatus ?? null) : null,
    id: c.id,
    earTag: c.earTag,
    earTagIsTemporary: c.earTagIsTemporary,
    name: c.name,
    category: c.category,
    sex: c.sex,
    breed: c.breed,
    dateOfBirth: dateOut(c.dateOfBirth),
    colorMarkings: c.colorMarkings,
    purpose: c.purpose,
    locationId: c.locationId,
    locationName: c.location?.name ?? null,
    origin: c.origin,
    purchaseDate: dateOut(c.purchaseDate),
    seller: c.seller,
    purchasePrice: moneyOut(c.purchasePrice),
    mother: c.mother,
    motherEarTag: c.motherEarTag,
    father: c.father,
    fatherEarTag: c.fatherEarTag,
    registrationNumber: c.registrationNumber,
    notes: c.notes,
    status: c.status,
    statusDate: dateOut(c.statusDate),
    statusReason: c.statusReason,
    salePrice: moneyOut(c.salePrice),
    photos: c.photos as CowPhotoDTO[],
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

async function loadDetail(userId: number, id: number): Promise<CowDetail> {
  const cow = await prisma.cow.findFirst({ where: { id, userId }, include: detailInclude });
  if (!cow) throw new AppError(404, sq.errors.cows.notFound);
  const badges = await cowHealthBadges(userId, [id], todayIso());
  return toDetail(cow, badges.get(id)!);
}

// ---------------------------------------------------------------- list

cowsRouter.get('/', async (req, res) => {
  const userId = uid(req);
  const q = cowListQuerySchema.parse(req.query);

  const where = buildCowWhere(userId, q);

  const dir = q.order;
  let primary: Prisma.CowOrderByWithRelationInput;
  switch (q.sort) {
    case 'name':
      primary = { name: dir };
      break;
    case 'category':
      primary = { category: dir };
      break;
    case 'status':
      primary = { status: dir };
      break;
    case 'createdAt':
      primary = { createdAt: dir };
      break;
    case 'age':
      // youngest first when ascending => latest birth date first
      primary = { dateOfBirth: dir === 'asc' ? 'desc' : 'asc' };
      break;
    default:
      primary = { earTag: dir };
  }

  const [total, rows] = await prisma.$transaction([
    prisma.cow.count({ where }),
    prisma.cow.findMany({
      where,
      orderBy: [primary, { id: 'asc' }],
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
      select: {
        id: true,
        earTag: true,
        earTagIsTemporary: true,
        name: true,
        category: true,
        sex: true,
        breed: true,
        dateOfBirth: true,
        status: true,
        purpose: true,
        breedingState: true,
        lastHeatDate: true,
        expectedCalvingDate: true,
        dryOffDate: true,
        nextHeatDate: true,
        location: { select: { name: true } },
        photos: { select: { id: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: 1 },
      },
    }),
  ]);

  const badges = await cowHealthBadges(userId, rows.map((r) => r.id), todayIso());
  const today = todayIso();
  const items: CowListItem[] = rows.map((c) => ({
    ...badges.get(c.id)!,
    // Breeding badge: active females only
    breedingStatus: c.status === 'ACTIVE' && c.sex === 'FEMALE' ? toBreedingStatusDTO(cacheFromCow(c), today).displayStatus : null,
    id: c.id,
    earTag: c.earTag,
    earTagIsTemporary: c.earTagIsTemporary,
    name: c.name,
    category: c.category,
    sex: c.sex,
    breed: c.breed,
    dateOfBirth: dateOut(c.dateOfBirth),
    status: c.status,
    purpose: c.purpose,
    locationName: c.location?.name ?? null,
    mainPhotoId: c.photos[0]?.id ?? null,
  }));
  res.json(paged(items, total, q.page, q.pageSize));
});

// Used by the mother/father pickers in the cow form.
cowsRouter.get('/lookup', async (req, res) => {
  const userId = uid(req);
  const q = cowLookupQuerySchema.parse(req.query);
  const where: Prisma.CowWhereInput = { userId };
  if (q.q) where.OR = [{ earTag: { contains: q.q } }, { name: { contains: q.q } }];
  if (q.sex) where.sex = q.sex;
  if (q.excludeId) where.id = { not: q.excludeId };
  if (q.activeOnly === '1') where.status = 'ACTIVE';
  const rows = await prisma.cow.findMany({
    where,
    orderBy: [{ status: 'asc' }, { earTag: 'asc' }],
    take: 20,
    select: { id: true, earTag: true, name: true, category: true, status: true },
  });
  const items: CowLookupItem[] = rows;
  res.json(items);
});

// ---------------------------------------------------------------- write helpers

type CowData = Omit<Prisma.CowUncheckedCreateInput, 'userId'>;

function buildData(input: CowFormValues): CowData {
  const bought = input.origin === 'BOUGHT';
  const active = input.status === 'ACTIVE';
  return {
    earTag: input.earTag,
    name: textIn(input.name),
    category: input.category,
    sex: input.sex,
    breed: textIn(input.breed),
    dateOfBirth: dateIn(input.dateOfBirth),
    colorMarkings: textIn(input.colorMarkings),
    purpose: input.purpose,
    locationId: input.locationId,
    origin: input.origin,
    purchaseDate: bought ? dateIn(input.purchaseDate) : null,
    seller: bought ? textIn(input.seller) : null,
    purchasePrice: bought ? parseMoney(input.purchasePrice) : null,
    motherId: input.motherId,
    motherEarTag: input.motherId ? null : textIn(input.motherEarTag),
    fatherId: input.fatherId,
    fatherEarTag: input.fatherId ? null : textIn(input.fatherEarTag),
    registrationNumber: textIn(input.registrationNumber),
    notes: textIn(input.notes),
    status: input.status,
    statusDate: active ? null : dateIn(input.statusDate),
    statusReason: active ? null : textIn(input.statusReason),
    salePrice: input.status === 'SOLD' ? parseMoney(input.salePrice) : null,
  };
}

/** Makes sure the chosen location and parents belong to this user; returns the location name. */
async function validateRefs(userId: number, input: CowFormValues, selfId?: number) {
  let locationName: string | null = null;
  if (input.locationId) {
    const loc = await prisma.location.findFirst({ where: { id: input.locationId, userId } });
    if (!loc) throw new AppError(400, sq.errors.cows.locationNotFound, { locationId: sq.errors.cows.locationNotFoundField });
    locationName = loc.name;
  }
  for (const [key, id] of [
    ['motherId', input.motherId],
    ['fatherId', input.fatherId],
  ] as const) {
    if (!id) continue;
    if (selfId && id === selfId) {
      throw new AppError(400, sq.errors.cows.ownParent, { [key]: sq.errors.cows.ownParentField });
    }
    const parent = await prisma.cow.findFirst({ where: { id, userId }, select: { id: true } });
    if (!parent) throw new AppError(400, sq.errors.cows.parentNotFound, { [key]: sq.errors.cows.parentNotFoundField });
  }
  return { locationName };
}

async function assertEarTagFree(userId: number, earTag: string, exceptId?: number) {
  const clash = await prisma.cow.findFirst({
    where: { userId, earTag, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true },
  });
  if (clash) {
    throw new AppError(409, sq.errors.cows.earTagTaken, { earTag: sq.errors.cows.earTagTakenField });
  }
}

type EventInput = Prisma.CowEventCreateManyInput;
function event(userId: number, cowId: number, type: string, eventDate: Date, data?: Prisma.InputJsonObject): EventInput {
  return { userId, cowId, type, eventDate, data };
}

/** Values compared to find out which plain fields changed during an edit. */
const TRACKED_FIELDS = [
  'earTag',
  'name',
  'sex',
  'breed',
  'dateOfBirth',
  'colorMarkings',
  'purpose',
  'origin',
  'purchaseDate',
  'seller',
  'purchasePrice',
  'motherId',
  'motherEarTag',
  'fatherId',
  'fatherEarTag',
  'registrationNumber',
  'notes',
] as const;

function comparable(v: unknown): string | number | null {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object' && typeof (v as { toNumber?: unknown }).toNumber === 'function') {
    return (v as { toNumber(): number }).toNumber();
  }
  return v as string | number;
}

function statusEvent(
  userId: number,
  cowId: number,
  from: string | null,
  data: Pick<CowData, 'status' | 'statusDate' | 'statusReason' | 'salePrice'>,
): EventInput {
  const price = data.salePrice === null || data.salePrice === undefined ? null : Number(data.salePrice);
  return event(userId, cowId, 'STATUS_CHANGED', (data.statusDate as Date | null) ?? todayDate(), {
    from,
    to: data.status as string,
    reason: data.statusReason ?? null,
    price,
  });
}

// ---------------------------------------------------------------- create / read / update

cowsRouter.post('/', async (req, res) => {
  const userId = uid(req);
  const input = cowFormSchema.parse(req.body);
  await validateRefs(userId, input);
  await assertEarTagFree(userId, input.earTag);
  const data = buildData(input);

  const cow = await prisma.$transaction(async (tx) => {
    const created = await tx.cow.create({ data: { ...data, userId } });
    const events: EventInput[] = [event(userId, created.id, 'REGISTERED', todayDate())];
    if (data.status !== 'ACTIVE') events.push(statusEvent(userId, created.id, null, data));
    await tx.cowEvent.createMany({ data: events });
    return created;
  });

  res.status(201).json(await loadDetail(userId, cow.id));
});

cowsRouter.get('/:id', async (req, res) => {
  res.json(await loadDetail(uid(req), paramId(req)));
});

cowsRouter.put('/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = cowFormSchema.parse(req.body);
  const old = await prisma.cow.findFirst({
    where: { id, userId },
    include: { location: { select: { name: true } } },
  });
  if (!old) throw new AppError(404, sq.errors.cows.notFound);

  const { locationName } = await validateRefs(userId, input, id);
  if (input.earTag !== old.earTag) await assertEarTagFree(userId, input.earTag, id);
  const data = buildData(input);
  // Typing a different ear tag replaces the placeholder: the animal now has its real tag.
  if (old.earTagIsTemporary && input.earTag !== old.earTag) data.earTagIsTemporary = false;

  const events: EventInput[] = [];
  const changed = TRACKED_FIELDS.filter(
    (f) => comparable((old as Record<string, unknown>)[f]) !== comparable((data as Record<string, unknown>)[f]),
  );
  if (changed.length) events.push(event(userId, id, 'UPDATED', todayDate(), { fields: [...changed] }));
  if (old.locationId !== data.locationId) {
    events.push(
      event(userId, id, 'LOCATION_CHANGED', todayDate(), {
        from: old.location?.name ?? null,
        to: locationName,
      }),
    );
  }
  if (old.category !== data.category) {
    events.push(event(userId, id, 'CATEGORY_CHANGED', todayDate(), { from: old.category, to: data.category }));
  }
  if (old.status !== data.status) events.push(statusEvent(userId, id, old.status, data));

  await prisma.$transaction(async (tx) => {
    await tx.cow.update({ where: { id }, data });
    if (events.length) await tx.cowEvent.createMany({ data: events });
    // A cow that is no longer active stops being fed: end her active feeding plan.
    if (old.status === 'ACTIVE' && data.status !== 'ACTIVE') {
      await endAssignments(tx, userId, { cowIds: [id] }, dateOut(data.statusDate as Date | null) ?? todayIso());
    }
  });

  res.json(await loadDetail(userId, id));
});

/** Quick status change from the profile page (sold / dead / slaughtered / back to active). */
cowsRouter.post('/:id/status', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = cowStatusSchema.parse(req.body);
  const old = await prisma.cow.findFirst({ where: { id, userId } });
  if (!old) throw new AppError(404, sq.errors.cows.notFound);

  const active = input.status === 'ACTIVE';
  const patch = {
    status: input.status,
    statusDate: active ? null : dateIn(input.statusDate),
    statusReason: active ? null : textIn(input.statusReason),
    salePrice: input.status === 'SOLD' ? parseMoney(input.salePrice) : null,
  };

  await prisma.$transaction(async (tx) => {
    await tx.cow.update({ where: { id }, data: patch });
    if (old.status !== input.status) await tx.cowEvent.create({ data: statusEvent(userId, id, old.status, patch) });
    if (old.status === 'ACTIVE' && input.status !== 'ACTIVE') {
      await endAssignments(tx, userId, { cowIds: [id] }, dateOut(patch.statusDate) ?? todayIso());
    }
  });
  res.json(await loadDetail(userId, id));
});

// ---------------------------------------------------------------- timeline

cowsRouter.get('/:id/events', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const cow = await prisma.cow.findFirst({
    where: { id, userId },
    select: { dateOfBirth: true, origin: true, purchaseDate: true, seller: true, purchasePrice: true },
  });
  if (!cow) throw new AppError(404, sq.errors.cows.notFound);
  const [stored, health, generalDocs, plans, weights, breedingEvents] = await Promise.all([
    prisma.cowEvent.findMany({ where: { cowId: id, userId }, orderBy: [{ eventDate: 'desc' }, { id: 'desc' }] }),
    prisma.healthRecord.findMany({ where: { cowId: id, userId } }),
    prisma.document.findMany({ where: { cowId: id, userId, healthRecordId: null } }),
    prisma.feedingAssignment.findMany({ where: { cowId: id, userId }, include: { plan: { select: { name: true } } } }),
    prisma.weightEntry.findMany({ where: { cowId: id, userId } }),
    prisma.breedingEvent.findMany({
      where: { cowId: id, userId },
      include: { bull: { select: { earTag: true, name: true } }, calves: { select: { sex: true, bornAlive: true } } },
    }),
  ]);

  const items: (CowEventDTO & { sortKey: number })[] = stored.map((e) => ({
    id: `e${e.id}`,
    type: e.type,
    eventDate: dateOut(e.eventDate)!,
    data: (e.data ?? {}) as Record<string, unknown>,
    sortKey: e.eventDate.getTime() * 1000 + (e.id % 1000),
  }));
  // Vaccines, treatments, vet visits and general documents are read from their own tables.
  for (const h of health) {
    items.push({
      id: `h${h.id}`,
      type: h.kind,
      eventDate: dateOut(h.recordDate)!,
      data: {
        recordId: h.id,
        vaccineName: h.vaccineName,
        dose: h.dose,
        vetName: h.vetName,
        nextDueDate: dateOut(h.nextDueDate),
        diagnosis: h.diagnosis,
        medicine: h.medicine,
        withdrawalMilkUntil: dateOut(h.withdrawalMilkUntil),
        withdrawalMeatUntil: dateOut(h.withdrawalMeatUntil),
      },
      sortKey: h.recordDate.getTime() * 1000 + (h.id % 1000),
    });
  }
  for (const d of generalDocs) {
    items.push({
      id: `d${d.id}`,
      type: 'DOCUMENT',
      eventDate: dateOut(d.docDate ?? d.createdAt)!,
      data: { documentId: d.id, title: d.title, docType: d.docType },
      sortKey: (d.docDate ?? d.createdAt).getTime() * 1000 + (d.id % 1000),
    });
  }
  for (const a of plans) {
    items.push({
      id: `a${a.id}`,
      type: 'FEEDING_PLAN',
      eventDate: dateOut(a.startDate)!,
      data: { planName: a.plan.name, endDate: dateOut(a.endDate) },
      sortKey: a.startDate.getTime() * 1000 + (a.id % 1000),
    });
  }
  for (const w of weights) {
    items.push({
      id: `w${w.id}`,
      type: 'WEIGHT',
      eventDate: dateOut(w.weighDate)!,
      data: { weightKg: Number(w.weightKg), estimated: w.isEstimated },
      sortKey: w.weighDate.getTime() * 1000 + (w.id % 1000),
    });
  }
  for (const b of breedingEvents) {
    items.push({
      id: `b${b.id}`,
      type: b.kind,
      eventDate: dateOut(b.eventDate)!,
      data: {
        inseminationType: b.inseminationType,
        bull: b.bull ? (b.bull.name ? `${b.bull.name} · ${b.bull.earTag}` : b.bull.earTag) : (b.bullName ?? b.semenCode),
        checkResult: b.checkResult,
        calvingOutcome: b.calvingOutcome,
        calves: b.calves.map((c) => ({ sex: c.sex, bornAlive: c.bornAlive })),
        notes: b.notes,
      },
      sortKey: b.eventDate.getTime() * 1000 + (b.id % 1000),
    });
  }
  // Birth and purchase are always derived from the current profile data.
  if (cow.dateOfBirth) {
    items.push({
      id: 'birth',
      type: 'BIRTH',
      eventDate: dateOut(cow.dateOfBirth)!,
      data: { origin: cow.origin },
      sortKey: cow.dateOfBirth.getTime() * 1000,
    });
  }
  if (cow.origin === 'BOUGHT' && cow.purchaseDate) {
    items.push({
      id: 'purchase',
      type: 'PURCHASE',
      eventDate: dateOut(cow.purchaseDate)!,
      data: { seller: cow.seller, price: moneyOut(cow.purchasePrice) },
      sortKey: cow.purchaseDate.getTime() * 1000,
    });
  }
  items.sort((a, b) => b.sortKey - a.sortKey);
  res.json(items.map(({ sortKey: _sortKey, ...rest }) => rest));
});

// ---------------------------------------------------------------- photos

cowsRouter.post('/:id/photos', upload.array('photos', 10), async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const files = (req.files ?? []) as Express.Multer.File[];
  if (!files.length) throw new AppError(400, sq.errors.files.choosePhotos);

  const cow = await prisma.cow.findFirst({
    where: { id, userId },
    select: { id: true, _count: { select: { photos: true } } },
  });
  if (!cow) throw new AppError(404, sq.errors.cows.notFound);
  if (cow._count.photos + files.length > MAX_PHOTOS_PER_COW) {
    throw new AppError(400, sq.errors.cows.maxPhotos(MAX_PHOTOS_PER_COW));
  }

  const last = await prisma.cowPhoto.aggregate({ where: { cowId: id, userId }, _max: { sortOrder: true } });
  let order = (last._max.sortOrder ?? -1) + 1;

  const stored = [];
  try {
    for (const f of files) stored.push(await storeImage(userId, 'cows', f.buffer));
  } catch (err) {
    await removeStored(...stored.flatMap((s) => [s.path, s.thumbPath]));
    throw err;
  }
  await prisma.$transaction([
    prisma.cowPhoto.createMany({
      data: stored.map((s) => ({ userId, cowId: id, path: s.path, thumbPath: s.thumbPath, sortOrder: order++ })),
    }),
    prisma.cowEvent.create({ data: event(userId, id, 'PHOTO_ADDED', todayDate(), { count: stored.length }) }),
  ]);
  res.status(201).json(await loadDetail(userId, id));
});

cowsRouter.put('/:id/photos/:photoId/main', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const photoId = paramId(req, 'photoId');
  const photos = await prisma.cowPhoto.findMany({
    where: { cowId: id, userId },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    select: { id: true },
  });
  if (!photos.some((p) => p.id === photoId)) throw new AppError(404, sq.errors.files.photoNotFound);
  const ordered = [photoId, ...photos.map((p) => p.id).filter((p) => p !== photoId)];
  await prisma.$transaction(
    ordered.map((pid, index) => prisma.cowPhoto.update({ where: { id: pid }, data: { sortOrder: index } })),
  );
  res.json(await loadDetail(userId, id));
});

cowsRouter.delete('/:id/photos/:photoId', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const photoId = paramId(req, 'photoId');
  const photo = await prisma.cowPhoto.findFirst({ where: { id: photoId, cowId: id, userId } });
  if (!photo) throw new AppError(404, sq.errors.files.photoNotFound);
  await prisma.cowPhoto.delete({ where: { id: photoId } });
  await removeStored(photo.path, photo.thumbPath);
  res.json(await loadDetail(userId, id));
});

// ---------------------------------------------------------------- family

function toMember(c: { id: number; earTag: string; name: string | null; category: CowListItem['category']; dateOfBirth: Date | null; status: CowListItem['status']; photos: { id: number }[] }): FamilyMember {
  return {
    id: c.id,
    earTag: c.earTag,
    name: c.name,
    category: c.category,
    dateOfBirth: dateOut(c.dateOfBirth),
    status: c.status,
    photoId: c.photos[0]?.id ?? null,
  };
}

/** Mother, father and children (everyone clickable). */
cowsRouter.get('/:id/family', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const select = {
    id: true,
    earTag: true,
    name: true,
    category: true,
    dateOfBirth: true,
    status: true,
    photos: { select: { id: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: 1 },
  } satisfies Prisma.CowSelect;
  const cow = await prisma.cow.findFirst({
    where: { id, userId },
    select: {
      motherEarTag: true,
      fatherEarTag: true,
      mother: { select },
      father: { select },
    },
  });
  if (!cow) throw new AppError(404, sq.errors.cows.notFound);
  const children = await prisma.cow.findMany({
    where: { userId, OR: [{ motherId: id }, { fatherId: id }] },
    select: { ...select, motherId: true },
    orderBy: [{ dateOfBirth: 'desc' }, { id: 'desc' }],
  });
  const body: FamilyDTO = {
    mother: cow.mother ? toMember(cow.mother) : null,
    motherEarTag: cow.motherEarTag,
    father: cow.father ? toMember(cow.father) : null,
    fatherEarTag: cow.fatherEarTag,
    children: children.map((c) => ({ ...toMember(c), role: c.motherId === id ? ('mother' as const) : ('father' as const) })),
  };
  res.json(body);
});

// ---------------------------------------------------------------- documents

cowsRouter.get('/:id/documents', (req, res) => listAnimalDocuments(req, res, 'cow'));
cowsRouter.post('/:id/documents', documentUpload, (req, res) => uploadAnimalDocuments(req, res, 'cow'));
