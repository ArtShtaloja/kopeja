import { Router } from 'express';
import { diffDays, weightSchema, type WeightDTO, type WeightSeriesDTO } from '@kopeja/shared';
import { prisma } from '../db';
import { AppError, paramId, uid } from '../lib/http';
import { dateIn, dateOut, textIn } from '../lib/serialize';
import { sq } from '@kopeja/shared';

export const weightsRouter = Router();

const r2 = (n: number) => Math.round(n * 100) / 100;

async function series(userId: number, cowId: number): Promise<WeightSeriesDTO> {
  const rows = await prisma.weightEntry.findMany({ where: { userId, cowId }, orderBy: [{ weighDate: 'asc' }, { id: 'asc' }] });
  const items: WeightDTO[] = rows.map((r, i) => {
    const prev = rows[i - 1];
    const days = prev ? diffDays(dateOut(prev.weighDate)!, dateOut(r.weighDate)!) : 0;
    return {
      id: r.id,
      weighDate: dateOut(r.weighDate)!,
      weightKg: Number(r.weightKg),
      isEstimated: r.isEstimated,
      notes: r.notes,
      gainPerDay: prev && days > 0 ? r2((Number(r.weightKg) - Number(prev.weightKg)) / days) : null,
    };
  });
  const first = items[0];
  const last = items.at(-1);
  const span = first && last ? diffDays(first.weighDate, last.weighDate) : 0;
  return {
    items,
    averageGainPerDay: first && last && span > 0 ? r2((last.weightKg - first.weightKg) / span) : null,
    totalGainKg: first && last && items.length > 1 ? r2(last.weightKg - first.weightKg) : null,
  };
}

async function assertCow(userId: number, id: number) {
  const cow = await prisma.cow.findFirst({ where: { id, userId }, select: { id: true } });
  if (!cow) throw new AppError(404, sq.errors.cows.notFound);
}

weightsRouter.get('/cow/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  await assertCow(userId, id);
  res.json(await series(userId, id));
});

weightsRouter.post('/cow/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  await assertCow(userId, id);
  const input = weightSchema.parse(req.body);
  await prisma.weightEntry.create({
    data: { userId, cowId: id, weighDate: dateIn(input.weighDate)!, weightKg: input.weightKg, isEstimated: input.isEstimated, notes: textIn(input.notes) },
  });
  res.status(201).json(await series(userId, id));
});

weightsRouter.put('/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = weightSchema.parse(req.body);
  const existing = await prisma.weightEntry.findFirst({ where: { id, userId } });
  if (!existing) throw new AppError(404, sq.errors.weights.notFound);
  await prisma.weightEntry.update({
    where: { id },
    data: { weighDate: dateIn(input.weighDate)!, weightKg: input.weightKg, isEstimated: input.isEstimated, notes: textIn(input.notes) },
  });
  res.json(await series(userId, existing.cowId));
});

weightsRouter.delete('/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const existing = await prisma.weightEntry.findFirst({ where: { id, userId } });
  if (!existing) throw new AppError(404, sq.errors.weights.notFound);
  await prisma.weightEntry.delete({ where: { id } });
  res.json(await series(userId, existing.cowId));
});
