import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  CHICKEN_BREEDS,
  COW_BREEDS,
  breedSchema,
  changePasswordSchema,
  locationSchema,
  profileSchema,
  vaccineTemplateSchema,
  feedTypeSchema,
  parsePricePerKg,
  type FeedTypeDTO,
  type BreedDTO,
  type LocationDTO,
  type VaccineTemplateDTO,
} from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, paramId, uid } from '../lib/http';
import { toUserDTO } from './auth';
import { sq } from '@kopeja/shared';

export const settingsRouter = Router();

// ---------------------------------------------------------------- profile + password

settingsRouter.put('/profile', async (req, res) => {
  const input = profileSchema.parse(req.body);
  const user = await prisma.user.update({ where: { id: uid(req) }, data: input });
  res.json({ user: toUserDTO(user) });
});

settingsRouter.post('/password', async (req, res) => {
  const userId = uid(req);
  const input = changePasswordSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(401, sq.errors.auth.required);

  const ok = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!ok) {
    throw new AppError(400, sq.errors.auth.currentPasswordWrong, {
      currentPassword: sq.errors.auth.currentPasswordWrongField,
    });
  }
  const passwordHash = await bcrypt.hash(input.newPassword, 12);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  // Sign out every other device after a password change.
  await prisma.session.deleteMany({ where: { userId, NOT: { sid: req.sessionID } } });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- locations (stalls / coops)

settingsRouter.get('/locations', async (req, res) => {
  const rows = await prisma.location.findMany({
    where: { userId: uid(req) },
    orderBy: { name: 'asc' },
    include: { _count: { select: { cows: true, flocks: true } } },
  });
  const items: LocationDTO[] = rows.map((l) => ({
    id: l.id,
    name: l.name,
    cowCount: l._count.cows,
    flockCount: l._count.flocks,
  }));
  res.json(items);
});

async function assertLocationNameFree(userId: number, name: string, exceptId?: number) {
  const clash = await prisma.location.findFirst({
    where: { userId, name, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true },
  });
  if (clash) throw new AppError(409, sq.errors.settings.nameTaken, { name: sq.errors.settings.nameTakenField });
}

settingsRouter.post('/locations', async (req, res) => {
  const userId = uid(req);
  const { name } = locationSchema.parse(req.body);
  await assertLocationNameFree(userId, name);
  const l = await prisma.location.create({ data: { userId, name } });
  res.status(201).json({ id: l.id, name: l.name, cowCount: 0, flockCount: 0 } satisfies LocationDTO);
});

settingsRouter.put('/locations/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const { name } = locationSchema.parse(req.body);
  const existing = await prisma.location.findFirst({ where: { id, userId } });
  if (!existing) throw new AppError(404, sq.errors.settings.locationNotFound);
  await assertLocationNameFree(userId, name, id);
  await prisma.location.update({ where: { id }, data: { name } });
  res.json({ ok: true });
});

settingsRouter.delete('/locations/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const loc = await prisma.location.findFirst({
    where: { id, userId },
    include: { _count: { select: { cows: true, flocks: true } } },
  });
  if (!loc) throw new AppError(404, sq.errors.settings.locationNotFound);
  const used = loc._count.cows + loc._count.flocks;
  if (used > 0) {
    throw new AppError(
      409,
      sq.errors.settings.locationInUse(used),
    );
  }
  await prisma.location.delete({ where: { id } });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- custom breeds

settingsRouter.get('/breeds', async (req, res) => {
  const rows = await prisma.customBreed.findMany({
    where: { userId: uid(req) },
    orderBy: [{ species: 'asc' }, { name: 'asc' }],
  });
  const items: BreedDTO[] = rows.map((b) => ({ id: b.id, name: b.name, species: b.species }));
  res.json(items);
});

settingsRouter.post('/breeds', async (req, res) => {
  const userId = uid(req);
  const { name, species } = breedSchema.parse(req.body);
  const builtIn: readonly string[] = species === 'COW' ? COW_BREEDS : CHICKEN_BREEDS;
  const dupMessage = sq.errors.settings.breedTaken;
  if (builtIn.some((b) => b.toLowerCase() === name.toLowerCase())) {
    throw new AppError(409, dupMessage, { name: dupMessage });
  }
  const clash = await prisma.customBreed.findFirst({ where: { userId, species, name } });
  if (clash) throw new AppError(409, dupMessage, { name: dupMessage });
  const b = await prisma.customBreed.create({ data: { userId, species, name } });
  res.status(201).json({ id: b.id, name: b.name, species: b.species } satisfies BreedDTO);
});

/** Breeds are stored as plain text on animals, so removing one never breaks existing records. */
settingsRouter.delete('/breeds/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const r = await prisma.customBreed.deleteMany({ where: { id, userId } });
  if (!r.count) throw new AppError(404, sq.errors.settings.breedNotFound);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- vaccine templates

function toTemplateDTO(t: { id: number; name: string; species: 'COW' | 'CHICKEN'; repeatIntervalDays: number | null; notes: string | null }): VaccineTemplateDTO {
  return { id: t.id, name: t.name, species: t.species, repeatIntervalDays: t.repeatIntervalDays, notes: t.notes };
}

settingsRouter.get('/vaccine-templates', async (req, res) => {
  const rows = await prisma.vaccineTemplate.findMany({
    where: { userId: uid(req) },
    orderBy: [{ species: 'asc' }, { name: 'asc' }],
  });
  res.json(rows.map(toTemplateDTO));
});

async function assertTemplateNameFree(userId: number, species: 'COW' | 'CHICKEN', name: string, exceptId?: number) {
  const clash = await prisma.vaccineTemplate.findFirst({
    where: { userId, species, name, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true },
  });
  if (clash) throw new AppError(409, sq.errors.settings.templateTaken, { name: sq.errors.settings.templateTakenField });
}

settingsRouter.post('/vaccine-templates', async (req, res) => {
  const userId = uid(req);
  const input = vaccineTemplateSchema.parse(req.body);
  await assertTemplateNameFree(userId, input.species, input.name);
  const t = await prisma.vaccineTemplate.create({
    data: { userId, species: input.species, name: input.name, repeatIntervalDays: input.repeatIntervalDays, notes: input.notes.trim() || null },
  });
  res.status(201).json(toTemplateDTO(t));
});

settingsRouter.put('/vaccine-templates/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = vaccineTemplateSchema.parse(req.body);
  const existing = await prisma.vaccineTemplate.findFirst({ where: { id, userId } });
  if (!existing) throw new AppError(404, sq.errors.settings.templateNotFound);
  await assertTemplateNameFree(userId, input.species, input.name, id);
  const t = await prisma.vaccineTemplate.update({
    where: { id },
    data: { species: input.species, name: input.name, repeatIntervalDays: input.repeatIntervalDays, notes: input.notes.trim() || null },
  });
  res.json(toTemplateDTO(t));
});

/** Records keep the vaccine name and match key, so deleting a template never breaks old records. */
settingsRouter.delete('/vaccine-templates/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const r = await prisma.vaccineTemplate.deleteMany({ where: { id, userId } });
  if (!r.count) throw new AppError(404, sq.errors.settings.templateNotFound);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- feed types

function toFeedTypeDTO(t: { id: number; name: string; unit: string; pricePerKg: { toNumber(): number } | null; _count: { planItems: number } }): FeedTypeDTO {
  return { id: t.id, name: t.name, unit: t.unit, pricePerKg: t.pricePerKg ? t.pricePerKg.toNumber() : null, planCount: t._count.planItems };
}

settingsRouter.get('/feed-types', async (req, res) => {
  const rows = await prisma.feedType.findMany({
    where: { userId: uid(req) },
    orderBy: { name: 'asc' },
    include: { _count: { select: { planItems: true } } },
  });
  res.json(rows.map(toFeedTypeDTO));
});

async function assertFeedNameFree(userId: number, name: string, exceptId?: number) {
  const clash = await prisma.feedType.findFirst({
    where: { userId, name, ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { id: true },
  });
  if (clash) throw new AppError(409, sq.errors.settings.feedTaken, { name: sq.errors.settings.feedTakenField });
}

settingsRouter.post('/feed-types', async (req, res) => {
  const userId = uid(req);
  const input = feedTypeSchema.parse(req.body);
  await assertFeedNameFree(userId, input.name);
  const t = await prisma.feedType.create({
    data: { userId, name: input.name, pricePerKg: parsePricePerKg(input.pricePerKg) },
    include: { _count: { select: { planItems: true } } },
  });
  res.status(201).json(toFeedTypeDTO(t));
});

settingsRouter.put('/feed-types/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = feedTypeSchema.parse(req.body);
  const existing = await prisma.feedType.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) throw new AppError(404, sq.errors.settings.feedNotFound);
  await assertFeedNameFree(userId, input.name, id);
  const t = await prisma.feedType.update({
    where: { id },
    data: { name: input.name, pricePerKg: parsePricePerKg(input.pricePerKg) },
    include: { _count: { select: { planItems: true } } },
  });
  res.json(toFeedTypeDTO(t));
});

settingsRouter.delete('/feed-types/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const t = await prisma.feedType.findFirst({ where: { id, userId }, include: { _count: { select: { planItems: true } } } });
  if (!t) throw new AppError(404, sq.errors.settings.feedNotFound);
  if (t._count.planItems > 0) {
    throw new AppError(409, sq.errors.settings.feedInUse(t._count.planItems));
  }
  await prisma.feedType.delete({ where: { id } });
  res.json({ ok: true });
});
