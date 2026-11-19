import { z } from 'zod';
import {
  ANIMAL_STATUSES,
  COW_CATEGORIES,
  COW_PURPOSES,
  COW_SORT_FIELDS,
  COW_STATUS_FILTERS,
  ORIGINS,
  SEXES,
  type CowCategory,
  type Sex,
} from '../enums';
import { todayIso } from '../time';
import { idOrNull, idParam, moneyText, optionalDate, pageQuery, sortOrder, text } from './common';

/** Cows and heifers are female, bulls are male, calves can be either. */
export function defaultSexForCategory(category: CowCategory): Sex | null {
  if (category === 'COW' || category === 'HEIFER') return 'FEMALE';
  if (category === 'BULL') return 'MALE';
  return null;
}

const statusShape = {
  status: z.enum(ANIMAL_STATUSES, { error: 'Zgjidhni statusin' }),
  statusDate: optionalDate,
  statusReason: text(300),
  salePrice: moneyText,
};

const cowObject = z.object({
  earTag: z
    .string()
    .trim()
    .min(1, 'Numri i vathës është i detyrueshëm')
    .max(40, 'Numri i vathës mund të ketë më së shumti 40 karaktere'),
  name: text(80),
  category: z.enum(COW_CATEGORIES, { error: 'Zgjidhni kategorinë' }),
  sex: z.enum(SEXES, { error: 'Zgjidhni gjininë' }),
  breed: text(80),
  dateOfBirth: optionalDate,
  colorMarkings: text(200),
  purpose: z.enum(COW_PURPOSES, { error: 'Zgjidhni qëllimin' }),
  locationId: idOrNull,
  origin: z.enum(ORIGINS, { error: 'Zgjidhni origjinën' }),
  purchaseDate: optionalDate,
  seller: text(120),
  purchasePrice: moneyText,
  motherId: idOrNull,
  motherEarTag: text(40),
  fatherId: idOrNull,
  fatherEarTag: text(40),
  registrationNumber: text(60),
  notes: text(5000),
  ...statusShape,
});

type StatusFields = { status: string; statusDate: string };

function refineStatus(v: StatusFields, ctx: z.RefinementCtx) {
  if (v.status !== 'ACTIVE' && v.statusDate === '') {
    ctx.addIssue({ code: 'custom', path: ['statusDate'], message: 'Shkruani datën' });
  }
  if (v.status !== 'ACTIVE' && v.statusDate > todayIso()) {
    ctx.addIssue({ code: 'custom', path: ['statusDate'], message: 'Data nuk mund të jetë në të ardhmen' });
  }
}

export const cowFormSchema = cowObject.superRefine((v, ctx) => {
  if (v.dateOfBirth && v.dateOfBirth > todayIso()) {
    ctx.addIssue({
      code: 'custom',
      path: ['dateOfBirth'],
      message: 'Data e lindjes nuk mund të jetë në të ardhmen',
    });
  }
  const expected = defaultSexForCategory(v.category);
  if (expected && v.sex !== expected) {
    ctx.addIssue({
      code: 'custom',
      path: ['sex'],
      message: expected === 'FEMALE' ? 'Kjo kategori është vetëm për femra' : 'Kjo kategori është vetëm për meshkuj',
    });
  }
  refineStatus(v, ctx);
});
export type CowFormValues = z.infer<typeof cowFormSchema>;

/** Used by the "change status" dialog on the cow profile. */
export const cowStatusSchema = z.object(statusShape).superRefine(refineStatus);
export type CowStatusValues = z.infer<typeof cowStatusSchema>;

export const cowListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.enum(COW_CATEGORIES).optional(),
  sex: z.enum(SEXES).optional(),
  breed: z.string().trim().max(80).optional(),
  status: z.enum(COW_STATUS_FILTERS).default('ACTIVE'),
  locationId: idParam.optional(),
  sort: z.enum(COW_SORT_FIELDS).default('earTag'),
  order: sortOrder,
  ...pageQuery,
});
export type CowListQuery = z.infer<typeof cowListQuerySchema>;

export const cowLookupQuerySchema = z.object({
  q: z.string().trim().max(80).default(''),
  sex: z.enum(SEXES).optional(),
  excludeId: idParam.optional(),
  /** "1" = only active cows (sold, dead and slaughtered cows are left out). */
  activeOnly: z.enum(['1', '0']).optional(),
});
