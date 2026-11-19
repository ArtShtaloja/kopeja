import { z } from 'zod';
import { sq } from '../i18n/sq';
import { BULK_MODES, COW_CATEGORIES, HEALTH_KINDS, DOC_TYPES, SPECIES } from '../enums';
import { todayIso } from '../time';
import { idOrNull, idParam, moneyText, optionalDate, pageQuery, requiredDate, text } from './common';

const dayCount = z
  .number({ error: sq.validation.health.daysCount })
  .int(sq.validation.integer)
  .min(0, sq.validation.health.daysNotNegative)
  .max(365, sq.validation.health.daysMax)
  .nullable();

const healthShape = {
  kind: z.enum(HEALTH_KINDS, { error: sq.validation.health.kind }),
  cowId: idOrNull,
  flockId: idOrNull,
  recordDate: requiredDate(sq.validation.date.enter).refine((d) => d <= todayIso(), sq.validation.date.future),
  // vaccinations
  vaccineTemplateId: idOrNull,
  vaccineName: text(120),
  batchNumber: text(80),
  nextDueDate: optionalDate,
  // shared
  dose: text(80),
  vetName: text(120),
  cost: moneyText,
  notes: text(5000),
  // treatments / vet visits
  diagnosis: text(200),
  treatment: text(300),
  medicine: text(160),
  duration: text(80),
  withdrawalMilkDays: dayCount,
  withdrawalEggsDays: dayCount,
  withdrawalMeatDays: dayCount,
};

type VaccineFields = { kind: string; vaccineName: string; recordDate: string; nextDueDate: string };

function refineVaccine(v: VaccineFields, ctx: z.RefinementCtx) {
  if (v.vaccineName.trim() === '') {
    ctx.addIssue({ code: 'custom', path: ['vaccineName'], message: sq.validation.health.vaccineName });
  }
  if (v.nextDueDate && v.nextDueDate < v.recordDate) {
    ctx.addIssue({ code: 'custom', path: ['nextDueDate'], message: sq.validation.health.nextDueBeforeGiven });
  }
}

export const healthRecordFormSchema = z.object(healthShape).superRefine((v, ctx) => {
  if ((v.cowId === null) === (v.flockId === null)) {
    ctx.addIssue({ code: 'custom', path: ['cowId'], message: sq.validation.health.animal });
  }
  if (v.kind === 'VACCINATION') refineVaccine(v, ctx);
  else if (v.diagnosis.trim() === '') {
    ctx.addIssue({ code: 'custom', path: ['diagnosis'], message: sq.validation.health.diagnosis });
  }
});
export type HealthRecordFormValues = z.infer<typeof healthRecordFormSchema>;

/** One vaccine given to many cows at once (all in one database transaction). */
export const bulkVaccinationSchema = z
  .object({
    mode: z.enum(BULK_MODES),
    cowIds: z.array(z.number().int().positive()).max(2000),
    category: z.enum(COW_CATEGORIES).nullable(),
    locationId: idOrNull,
    recordDate: healthShape.recordDate,
    vaccineTemplateId: idOrNull,
    vaccineName: text(120),
    batchNumber: text(80),
    nextDueDate: optionalDate,
    dose: text(80),
    vetName: text(120),
    cost: moneyText,
    notes: text(5000),
  })
  .superRefine((v, ctx) => {
    if (v.mode === 'IDS' && v.cowIds.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['cowIds'], message: sq.validation.health.chooseCow });
    }
    if (v.mode === 'CATEGORY' && !v.category) {
      ctx.addIssue({ code: 'custom', path: ['category'], message: sq.validation.health.chooseCategory });
    }
    if (v.mode === 'LOCATION' && !v.locationId) {
      ctx.addIssue({ code: 'custom', path: ['locationId'], message: sq.validation.health.chooseStall });
    }
    refineVaccine({ kind: 'VACCINATION', ...v }, ctx);
  });
export type BulkVaccinationValues = z.infer<typeof bulkVaccinationSchema>;

export const healthListQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  animal: z.enum(['cow', 'flock']).optional(),
  cowId: idParam.optional(),
  flockId: idParam.optional(),
  kind: z.enum(HEALTH_KINDS).optional(),
  vet: z.string().trim().max(120).optional(),
  q: z.string().trim().max(120).optional(),
  ...pageQuery,
});
export type HealthListQuery = z.infer<typeof healthListQuerySchema>;

export const vaccineTemplateSchema = z.object({
  name: z.string().trim().min(1, sq.validation.health.templateName).max(120, sq.validation.health.templateNameMax(120)),
  species: z.enum(SPECIES),
  repeatIntervalDays: z
    .number({ error: sq.validation.health.intervalDays })
    .int(sq.validation.integer)
    .min(1, sq.validation.health.intervalMin)
    .max(3650, sq.validation.health.intervalMax)
    .nullable(),
  notes: text(300),
});
export type VaccineTemplateValues = z.infer<typeof vaccineTemplateSchema>;

export const documentMetaSchema = z.object({
  title: text(160),
  docType: z.enum(DOC_TYPES).default('OTHER'),
  docDate: optionalDate,
  notes: text(1000),
});
export type DocumentMetaValues = z.infer<typeof documentMetaSchema>;

/** Editing an existing document needs a title. */
export const documentEditSchema = documentMetaSchema.extend({
  title: z.string().trim().min(1, sq.validation.health.documentTitle).max(160, sq.validation.health.documentTitleMax(160)),
});
export type DocumentEditValues = z.infer<typeof documentEditSchema>;
