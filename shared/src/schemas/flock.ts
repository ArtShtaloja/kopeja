import { z } from 'zod';
import { FLOCK_PURPOSES, FLOCK_SORT_FIELDS } from '../enums';
import { todayIso } from '../dates';
import { idOrNull, idParam, optionalDate, pageQuery, requiredDate, sortOrder, text } from './common';

export const flockFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Shkruani emrin e tufës').max(80),
    breed: text(80),
    purpose: z.enum(FLOCK_PURPOSES, { error: 'Zgjidhni qëllimin' }),
    acquiredDate: optionalDate,
    startingCount: z
      .number({ error: 'Shkruani numrin e pulave' })
      .int('Shkruani një numër të plotë')
      .min(1, 'Numri fillestar duhet të jetë të paktën 1')
      .max(1_000_000),
    currentCount: z
      .number({ error: 'Shkruani numrin aktual' })
      .int('Shkruani një numër të plotë')
      .min(0, 'Numri nuk mund të jetë negativ')
      .max(1_000_000),
    locationId: idOrNull,
    notes: text(5000),
  })
  .superRefine((v, ctx) => {
    if (v.acquiredDate && v.acquiredDate > todayIso()) {
      ctx.addIssue({
        code: 'custom',
        path: ['acquiredDate'],
        message: 'Data nuk mund të jetë në të ardhmen',
      });
    }
  });
export type FlockFormValues = z.infer<typeof flockFormSchema>;

export const mortalitySchema = z.object({
  date: requiredDate('Shkruani datën').refine((d) => d <= todayIso(), 'Data nuk mund të jetë në të ardhmen'),
  count: z
    .number({ error: 'Shkruani sa pula ngordhën' })
    .int('Shkruani një numër të plotë')
    .min(1, 'Numri duhet të jetë të paktën 1')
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
