import { z } from 'zod';
import { sq } from '../i18n/sq';
import { ASSIGN_MODES, COW_CATEGORIES, SPECIES } from '../enums';
import { todayIso } from '../time';
import { idOrNull, idParam, requiredDate, text } from './common';

const notFuture = (d: string) => d <= todayIso();
const pastOrToday = (message: string = sq.validation.date.invalid) =>
  requiredDate(message).refine(notFuture, sq.validation.date.future);

/** Liters / kg with at most one decimal. */
const oneDecimal = (d: number) => Math.abs(d * 10 - Math.round(d * 10)) < 1e-6;

// ------------------------------------------------------------------ feeding

export const feedTypeSchema = z.object({
  name: z.string().trim().min(1, sq.validation.production.feedName).max(80, sq.validation.production.feedNameMax(80)),
  /** Price per kg as typed by a person: "" or "0,25". */
  pricePerKg: z
    .string()
    .trim()
    .refine((s) => s === '' || /^\d{1,5}([.,]\d{1,3})?$/.test(s), sq.validation.production.feedPrice),
});
export type FeedTypeValues = z.infer<typeof feedTypeSchema>;

export const feedingPlanSchema = z
  .object({
    name: z.string().trim().min(1, sq.validation.production.planName).max(120, sq.validation.production.planNameMax(120)),
    species: z.enum(SPECIES, { error: sq.validation.production.planSpecies }),
    notes: text(500),
    items: z
      .array(
        z.object({
          feedTypeId: idParam,
          dailyAmount: z
            .number({ error: sq.validation.production.amount })
            .positive(sq.validation.production.amountPositive)
            .max(1000, sq.validation.production.amountTooBig),
        }),
      )
      .min(1, sq.validation.production.planItems)
      .max(30),
  })
  .superRefine((v, ctx) => {
    const seen = new Set<number>();
    v.items.forEach((it, i) => {
      if (seen.has(it.feedTypeId)) {
        ctx.addIssue({ code: 'custom', path: ['items', i, 'feedTypeId'], message: sq.validation.production.feedDuplicate });
      }
      seen.add(it.feedTypeId);
    });
  });
export type FeedingPlanValues = z.infer<typeof feedingPlanSchema>;

export const assignPlanSchema = z
  .object({
    planId: idParam,
    mode: z.enum(ASSIGN_MODES),
    cowIds: z.array(z.number().int().positive()).max(2000),
    category: z.enum(COW_CATEGORIES).nullable(),
    locationId: idOrNull,
    flockIds: z.array(z.number().int().positive()).max(200),
    startDate: pastOrToday(sq.validation.date.enterStart),
  })
  .superRefine((v, ctx) => {
    if (v.mode === 'COWS' && v.cowIds.length === 0) ctx.addIssue({ code: 'custom', path: ['cowIds'], message: sq.validation.production.chooseCow });
    if (v.mode === 'CATEGORY' && !v.category) ctx.addIssue({ code: 'custom', path: ['category'], message: sq.validation.production.chooseCategory });
    if (v.mode === 'LOCATION' && !v.locationId) ctx.addIssue({ code: 'custom', path: ['locationId'], message: sq.validation.production.chooseStall });
    if (v.mode === 'FLOCKS' && v.flockIds.length === 0) ctx.addIssue({ code: 'custom', path: ['flockIds'], message: sq.validation.production.chooseFlock });
  });
export type AssignPlanValues = z.infer<typeof assignPlanSchema>;

export const unassignSchema = z.object({
  cowIds: z.array(z.number().int().positive()).max(2000).default([]),
  flockIds: z.array(z.number().int().positive()).max(200).default([]),
  endDate: pastOrToday(sq.validation.date.enter),
});

export const feedingExceptionSchema = z
  .object({
    cowId: idOrNull,
    flockId: idOrNull,
    logDate: pastOrToday(sq.validation.date.enter),
    feedTypeId: idOrNull,
    /** Signed amount: + more than planned, - less than planned. */
    deltaAmount: z.number({ error: sq.validation.number }).min(-1000).max(1000).nullable(),
    notes: text(500),
  })
  .superRefine((v, ctx) => {
    if ((v.cowId === null) === (v.flockId === null)) {
      ctx.addIssue({ code: 'custom', path: ['cowId'], message: sq.validation.production.chooseAnimal });
    }
    if (v.deltaAmount !== null && v.feedTypeId === null) {
      ctx.addIssue({ code: 'custom', path: ['feedTypeId'], message: sq.validation.production.chooseFeed });
    }
    if (v.deltaAmount === null && v.notes.trim() === '') {
      ctx.addIssue({ code: 'custom', path: ['notes'], message: sq.validation.production.amountOrNote });
    }
  });
export type FeedingExceptionValues = z.infer<typeof feedingExceptionSchema>;

export const asPlannedSchema = z.object({
  date: pastOrToday(sq.validation.date.enter),
  cowIds: z.array(z.number().int().positive()).max(2000).default([]),
  flockIds: z.array(z.number().int().positive()).max(200).default([]),
  /** Every active animal that has a plan. */
  all: z.boolean().default(false),
});

// ------------------------------------------------------------------ milk

const liters = z
  .number({ error: sq.validation.production.liters })
  .min(0, sq.validation.production.litersNegative)
  .max(80, sq.validation.production.litersMax(80))
  .refine(oneDecimal, sq.validation.production.oneDecimal)
  .nullable();

export const milkEntriesSchema = z.object({
  date: pastOrToday(),
  entries: z
    .array(z.object({ cowId: idParam, morningL: liters, eveningL: liters }))
    .max(2000),
});
export type MilkEntriesValues = z.infer<typeof milkEntriesSchema>;

export const milkFarmTotalSchema = z.object({
  date: pastOrToday(),
  totalL: z
    .number({ error: sq.validation.production.liters })
    .min(0, sq.validation.production.litersNegative)
    .max(100000)
    .refine(oneDecimal, sq.validation.production.oneDecimal),
  notes: text(300),
});
export type MilkFarmTotalValues = z.infer<typeof milkFarmTotalSchema>;

// ------------------------------------------------------------------ eggs

export const eggEntriesSchema = z
  .object({
    date: pastOrToday(),
    entries: z
      .array(
        z.object({
          flockId: idParam,
          eggsTotal: z.number({ error: sq.validation.production.eggsNumber }).int(sq.validation.integer).min(0).max(1_000_000),
          eggsBroken: z.number({ error: sq.validation.production.eggsNumber }).int(sq.validation.integer).min(0).max(1_000_000),
        }),
      )
      .max(200),
  })
  .superRefine((v, ctx) => {
    v.entries.forEach((e, i) => {
      if (e.eggsBroken > e.eggsTotal) {
        ctx.addIssue({ code: 'custom', path: ['entries', i, 'eggsBroken'], message: sq.validation.production.brokenMoreThanTotal });
      }
    });
  });
export type EggEntriesValues = z.infer<typeof eggEntriesSchema>;

// ------------------------------------------------------------------ weight

export const weightSchema = z.object({
  weighDate: pastOrToday(),
  weightKg: z
    .number({ error: sq.validation.production.weight })
    .positive(sq.validation.production.weightPositive)
    .max(2000, sq.validation.production.weightTooBig)
    .refine(oneDecimal, sq.validation.production.oneDecimal),
  isEstimated: z.boolean(),
  notes: text(300),
});
export type WeightValues = z.infer<typeof weightSchema>;

export const seriesQuerySchema = z.object({
  days: z.coerce.number().int().refine((d) => [30, 90, 365].includes(d), sq.validation.production.periodDays).default(30),
});

export const rangeQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
});

export function parsePricePerKg(s: string): number | null {
  const t = s.trim();
  if (t === '') return null;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
