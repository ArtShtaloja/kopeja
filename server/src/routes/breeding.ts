import { Router } from 'express';
import { Prisma } from '@prisma/client';
import {
  breedingEventSchema,
  createCalfProfilesSchema,
  parseMoney,
  todayIso,
  type BreedingEventDTO,
  type BreedingEventValues,
  type CowBreedingDTO,
} from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, paramId, uid } from '../lib/http';
import { dateIn, dateOut, moneyOut, textIn, todayDate } from '../lib/serialize';
import { cacheFromCow, recomputeBreeding, toBreedingStatusDTO } from '../lib/breeding';
import { nextTempTags } from '../lib/tempTag';
import { sq } from '@kopeja/shared';

export const breedingRouter = Router();

const eventInclude = {
  bull: { select: { id: true, earTag: true, name: true } },
  calves: {
    orderBy: { id: 'asc' },
    include: { cow: { select: { id: true, earTag: true, name: true, earTagIsTemporary: true } } },
  },
} satisfies Prisma.BreedingEventInclude;
type EventRow = Prisma.BreedingEventGetPayload<{ include: typeof eventInclude }>;

function toDTO(e: EventRow): BreedingEventDTO {
  return {
    id: e.id,
    kind: e.kind,
    eventDate: dateOut(e.eventDate)!,
    notes: e.notes,
    inseminationType: e.inseminationType,
    bull: e.bull ? { id: e.bull.id, label: e.bull.name ? `${e.bull.name} · ${e.bull.earTag}` : e.bull.earTag } : null,
    bullName: e.bullName,
    semenCode: e.semenCode,
    technician: e.technician,
    cost: moneyOut(e.cost),
    checkResult: e.checkResult,
    calvingOutcome: e.calvingOutcome,
    inseminationId: e.inseminationId,
    calves: e.calves.map((c) => ({ id: c.id, sex: c.sex, bornAlive: c.bornAlive, cow: c.cow })),
  };
}

async function loadFemale(userId: number, id: number) {
  const cow = await prisma.cow.findFirst({ where: { id, userId } });
  if (!cow) throw new AppError(404, sq.errors.cows.notFound);
  if (cow.sex !== 'FEMALE') throw new AppError(400, sq.errors.breeding.femaleOnly);
  return cow;
}

async function cowBreeding(userId: number, cowId: number): Promise<CowBreedingDTO> {
  const [cow, events] = await Promise.all([
    prisma.cow.findFirstOrThrow({ where: { id: cowId, userId } }),
    prisma.breedingEvent.findMany({
      where: { userId, cowId },
      include: eventInclude,
      orderBy: [{ eventDate: 'desc' }, { id: 'desc' }],
    }),
  ]);
  return { status: toBreedingStatusDTO(cacheFromCow(cow)), events: events.map(toDTO) };
}

/** The insemination a check or calving belongs to: the latest one on or before the date, after the previous calving. */
async function findInsemination(db: Prisma.TransactionClient | typeof prisma, userId: number, cowId: number, onOrBefore: Date, excludeId?: number) {
  const lastCalving = await db.breedingEvent.findFirst({
    where: { userId, cowId, kind: 'CALVING', eventDate: { lt: onOrBefore }, ...(excludeId ? { id: { not: excludeId } } : {}) },
    orderBy: [{ eventDate: 'desc' }, { id: 'desc' }],
    select: { eventDate: true },
  });
  return db.breedingEvent.findFirst({
    where: {
      userId,
      cowId,
      kind: 'INSEMINATION',
      eventDate: { lte: onOrBefore, ...(lastCalving ? { gt: lastCalving.eventDate } : {}) },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    orderBy: [{ eventDate: 'desc' }, { id: 'desc' }],
  });
}

async function checkBull(userId: number, bullId: number | null) {
  if (!bullId) return;
  const bull = await prisma.cow.findFirst({ where: { id: bullId, userId }, select: { sex: true } });
  if (!bull) throw new AppError(400, sq.errors.breeding.bullNotFound, { bullId: sq.errors.breeding.bullNotFoundField });
  if (bull.sex !== 'MALE') throw new AppError(400, sq.errors.breeding.notABull, { bullId: sq.errors.breeding.notABullField });
}

function eventData(input: BreedingEventValues) {
  const ins = input.kind === 'INSEMINATION';
  return {
    notes: textIn(input.notes),
    inseminationType: ins ? input.inseminationType : null,
    bullId: ins ? input.bullId : null,
    bullName: ins ? textIn(input.bullName) : null,
    semenCode: ins ? textIn(input.semenCode) : null,
    technician: ins ? textIn(input.technician) : null,
    cost: ins ? parseMoney(input.cost) : null,
    checkResult: input.kind === 'PREGNANCY_CHECK' ? input.checkResult : null,
    calvingOutcome: input.kind === 'CALVING' ? input.calvingOutcome : null,
  };
}

// ---------------------------------------------------------------- read

breedingRouter.get('/cow/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  await loadFemale(userId, id);
  res.json(await cowBreeding(userId, id));
});

// ---------------------------------------------------------------- create

breedingRouter.post('/cow/:id/events', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = breedingEventSchema.parse(req.body);
  await loadFemale(userId, id);
  await checkBull(userId, input.bullId);
  const eventDate = dateIn(input.eventDate)!;

  await prisma.$transaction(async (tx) => {
    const link = input.kind === 'PREGNANCY_CHECK' || input.kind === 'CALVING' ? await findInsemination(tx, userId, id, eventDate) : null;
    const created = await tx.breedingEvent.create({
      data: { userId, cowId: id, kind: input.kind, eventDate, inseminationId: link?.id ?? null, ...eventData(input) },
    });
    if (input.kind === 'CALVING') {
      await tx.calf.createMany({ data: input.calves.map((c) => ({ userId, calvingId: created.id, sex: c.sex, bornAlive: c.bornAlive })) });
    }
    await recomputeBreeding(tx, userId, id);
  });
  res.status(201).json(await cowBreeding(userId, id));
});

// ---------------------------------------------------------------- edit / delete (both recalculate the cow's dates)

breedingRouter.put('/events/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = breedingEventSchema.parse(req.body);
  const existing = await prisma.breedingEvent.findFirst({ where: { id, userId }, include: { calves: true } });
  if (!existing) throw new AppError(404, sq.errors.generic.recordNotFound);
  if (existing.kind !== input.kind) throw new AppError(400, sq.errors.breeding.kindLocked);
  await checkBull(userId, input.bullId);
  const eventDate = dateIn(input.eventDate)!;

  await prisma.$transaction(async (tx) => {
    const link = input.kind === 'PREGNANCY_CHECK' || input.kind === 'CALVING' ? await findInsemination(tx, userId, existing.cowId, eventDate, id) : null;
    await tx.breedingEvent.update({
      where: { id },
      data: { eventDate, inseminationId: link?.id ?? existing.inseminationId, ...eventData(input) },
    });
    if (input.kind === 'CALVING') {
      // Calves that already have a profile stay as they are; the rest follow the edited list.
      const withProfile = existing.calves.filter((c) => c.cowId !== null);
      if (input.calves.length < withProfile.length) {
        throw new AppError(400, sq.errors.breeding.cannotRemoveProfiledCalves, { calves: sq.errors.breeding.cannotRemoveProfiledCalvesField });
      }
      await tx.calf.deleteMany({ where: { calvingId: id, userId, cowId: null } });
      const rest = input.calves.slice(withProfile.length);
      if (rest.length) await tx.calf.createMany({ data: rest.map((c) => ({ userId, calvingId: id, sex: c.sex, bornAlive: c.bornAlive })) });
    }
    // Editing a date (or a result) changes the expected calving / dry-off / heat dates.
    await recomputeBreeding(tx, userId, existing.cowId);
  });
  res.json(await cowBreeding(userId, existing.cowId));
});

breedingRouter.delete('/events/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const existing = await prisma.breedingEvent.findFirst({ where: { id, userId }, select: { cowId: true } });
  if (!existing) throw new AppError(404, sq.errors.generic.recordNotFound);
  await prisma.$transaction(async (tx) => {
    await tx.breedingEvent.delete({ where: { id } }); // calf rows go with it; created calf profiles stay
    await recomputeBreeding(tx, userId, existing.cowId);
  });
  res.json(await cowBreeding(userId, existing.cowId));
});

// ---------------------------------------------------------------- calf profiles

/**
 * Creates each calf's profile: category calf, mother, date of birth = calving date, father from the
 * insemination record. The ear tag is optional: without one a unique temporary tag (PËRK-0001)
 * is generated and the calf gets the "Pa vathë" badge until the real tag is entered.
 */
breedingRouter.post('/events/:id/calf-profiles', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = createCalfProfilesSchema.parse(req.body);
  const calving = await prisma.breedingEvent.findFirst({
    where: { id, userId, kind: 'CALVING' },
    include: { calves: true, insemination: true },
  });
  if (!calving) throw new AppError(404, sq.errors.breeding.calvingNotFound);
  const mother = await prisma.cow.findFirstOrThrow({ where: { id: calving.cowId, userId } });

  const requested = input.calves.map((c) => ({ ...c, calf: calving.calves.find((x) => x.id === c.calfId) }));
  for (const r of requested) {
    if (!r.calf) throw new AppError(400, sq.errors.breeding.calfNotFound);
    if (!r.calf.bornAlive) throw new AppError(400, sq.errors.breeding.stillbornNoProfile);
    if (r.calf.cowId) throw new AppError(400, sq.errors.breeding.calfHasProfile);
  }
  const typedTags = requested.map((r) => r.earTag.trim()).filter(Boolean);
  if (new Set(typedTags).size !== typedTags.length) throw new AppError(400, sq.errors.breeding.duplicateTags, { calves: sq.errors.breeding.duplicateTagsField });
  if (typedTags.length) {
    const clash = await prisma.cow.findFirst({ where: { userId, earTag: { in: typedTags } }, select: { earTag: true } });
    if (clash) throw new AppError(409, sq.errors.breeding.tagTaken(clash.earTag), { calves: sq.errors.breeding.tagTakenField(clash.earTag) });
  }

  const bullId = calving.insemination?.bullId ?? null;
  const fatherTag = bullId ? null : textIn(calving.insemination?.bullName ?? calving.insemination?.semenCode);

  const created = await prisma.$transaction(async (tx) => {
    const tempNeeded = requested.filter((r) => !r.earTag.trim()).length;
    const temp = tempNeeded ? await nextTempTags(tx, userId, tempNeeded) : [];
    let t = 0;
    const out: { calfId: number; cowId: number; earTag: string; temporary: boolean }[] = [];
    for (const r of requested) {
      const typed = r.earTag.trim();
      const earTag = typed || temp[t++]!;
      const cow = await tx.cow.create({
        data: {
          userId,
          earTag,
          earTagIsTemporary: !typed,
          name: textIn(r.name),
          category: 'CALF',
          sex: r.calf!.sex,
          breed: mother.breed,
          dateOfBirth: calving.eventDate,
          colorMarkings: null,
          purpose: mother.purpose,
          locationId: mother.locationId,
          origin: 'BORN_ON_FARM',
          motherId: mother.id,
          fatherId: bullId,
          fatherEarTag: fatherTag,
        },
      });
      await tx.cowEvent.create({ data: { userId, cowId: cow.id, type: 'REGISTERED', eventDate: todayDate() } });
      await tx.calf.update({ where: { id: r.calf!.id }, data: { cowId: cow.id } });
      out.push({ calfId: r.calf!.id, cowId: cow.id, earTag, temporary: !typed });
    }
    return out;
  });
  res.status(201).json({ created, breeding: await cowBreeding(userId, calving.cowId), today: todayIso() });
});
