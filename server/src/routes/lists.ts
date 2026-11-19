import { Router } from 'express';
import { CHICKEN_BREEDS, COW_BREEDS, type ListsDTO } from '@kopeja/shared';
import { prisma } from '../db';
import { uid } from '../lib/http';

export const listsRouter = Router();

const OTHER = 'Tjetër';

/** Built-in breeds (without "Tjetër"), then custom + used ones, then "Tjetër" last. */
function mergeBreeds(builtIn: readonly string[], extra: string[]): string[] {
  const base = builtIn.filter((b) => b !== OTHER);
  const seen = new Set(base.map((b) => b.toLowerCase()));
  const out = [...base];
  for (const name of extra.sort((a, b) => a.localeCompare(b, 'sq'))) {
    if (!seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      out.push(name);
    }
  }
  out.push(OTHER);
  return out;
}

listsRouter.get('/', async (req, res) => {
  const userId = uid(req);
  const [locations, customBreeds, usedCowBreeds, usedFlockBreeds] = await Promise.all([
    prisma.location.findMany({ where: { userId }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.customBreed.findMany({ where: { userId } }),
    prisma.cow.findMany({
      where: { userId, breed: { not: null } },
      select: { breed: true },
      distinct: ['breed'],
    }),
    prisma.flock.findMany({
      where: { userId, breed: { not: null } },
      select: { breed: true },
      distinct: ['breed'],
    }),
  ]);

  const cowExtra = [
    ...customBreeds.filter((b) => b.species === 'COW').map((b) => b.name),
    ...usedCowBreeds.map((c) => c.breed!),
  ];
  const chickenExtra = [
    ...customBreeds.filter((b) => b.species === 'CHICKEN').map((b) => b.name),
    ...usedFlockBreeds.map((f) => f.breed!),
  ];

  const body: ListsDTO = {
    locations,
    cowBreeds: mergeBreeds(COW_BREEDS, cowExtra),
    chickenBreeds: mergeBreeds(CHICKEN_BREEDS, chickenExtra),
  };
  res.json(body);
});
