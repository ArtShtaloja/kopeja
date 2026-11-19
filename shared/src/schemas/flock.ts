import { z } from 'zod';
import { sq } from '../i18n/sq';
import { FLOCK_PURPOSES, FLOCK_SORT_FIELDS } from '../enums';
import { todayIso } from '../time';
import { idOrNull, idParam, optionalDate, pageQuery, requiredDate, sortOrder, text } from './common';

export const flockFormSchema = z
  .object({
    name: z.string().trim().min(1, sq.validation.flock.name).max(80),
    breed: text(80),
    purpose: z.enum(FLOCK_PURPOSES, { error: sq.validation.flock.purpose }),
    acquiredDate: optionalDate,
    startingCount: z
      .number({ error: sq.validation.flock.startingCount })
      .int(sq.validation.integer)
      .min(1, sq.validation.flock.startingCountMin)
      .max(1_000_000),
    currentCount: z
      .number({ error: sq.validation.flock.currentCount })
      .int(sq.validation.integer)
      .min(0, sq.validation.flock.notNegative)
      .max(1_000_000),
    locationId: idOrNull,
    notes: text(5000),
  })
  .superRefine((v, ctx) => {
    if (v.acquiredDate && v.acquiredDate > todayIso()) {
      ctx.addIssue({
        code: 'custom',
        path: ['acquiredDate'],
        message: sq.validation.date.future,
      });
    }
  });
export type FlockFormValues = z.infer<typeof flockFormSchema>;

export const mortalitySchema = z.object({
  date: requiredDate(sq.validation.date.enter).refine((d) => d <= todayIso(), sq.validation.date.future),
  count: z
    .number({ error: sq.validation.flock.deadCount })
    .int(sq.validation.integer)
    .min(1, sq.validation.flock.deadCountMin)
    .max(1_000_000),
  cause: text(200),
});
export type MortalityValues = z.infer<typeof mortalitySchema>;

export const flockListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  breed: z.string().trim().max(80).optional(),
  purpose: z.enum(FLOCK_PURPOSES).optional(),
  locationId: idParam.optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED', 'ALL']).default('ACTIVE'),
  sort: z.enum(FLOCK_SORT_FIELDS).default('name'),
  order: sortOrder,
  ...pageQuery,
});
export type FlockListQuery = z.infer<typeof flockListQuerySchema>;
