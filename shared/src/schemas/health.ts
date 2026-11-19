import { z } from 'zod';
import { BULK_MODES, COW_CATEGORIES, HEALTH_KINDS, DOC_TYPES, SPECIES } from '../enums';
import { todayIso } from '../time';
import { idOrNull, idParam, moneyText, optionalDate, pageQuery, requiredDate, text } from './common';

const dayCount = z
  .number({ error: 'Shkruani numrin e ditëve' })
  .int('Shkruani një numër të plotë')
  .min(0, 'Numri nuk mund të jetë negativ')
  .max(365, 'Maksimumi 365 ditë')
  .nullable();

const healthShape = {
  kind: z.enum(HEALTH_KINDS, { error: 'Zgjidhni llojin' }),
  cowId: idOrNull,
  flockId: idOrNull,
  recordDate: requiredDate('Shkruani datën').refine((d) => d <= todayIso(), 'Data nuk mund të jetë në të ardhmen'),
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
    ctx.addIssue({ code: 'custom', path: ['vaccineName'], message: 'Zgjidhni ose shkruani vaksinën' });
  }
  if (v.nextDueDate && v.nextDueDate < v.recordDate) {
    ctx.addIssue({ code: 'custom', path: ['nextDueDate'], message: 'Afati i radhës nuk mund të jetë para datës së dhënies' });
  }
}

export const healthRecordFormSchema = z.object(healthShape).superRefine((v, ctx) => {
  if ((v.cowId === null) === (v.flockId === null)) {
    ctx.addIssue({ code: 'custom', path: ['cowId'], message: 'Zgjidhni një lopë ose një tufë' });
  }
  if (v.kind === 'VACCINATION') refineVaccine(v, ctx);
  else if (v.diagnosis.trim() === '') {
    ctx.addIssue({ code: 'custom', path: ['diagnosis'], message: 'Shkruani problemin ose diagnozën' });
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
      ctx.addIssue({ code: 'custom', path: ['cowIds'], message: 'Zgjidhni të paktën një lopë' });
    }
    if (v.mode === 'CATEGORY' && !v.category) {
      ctx.addIssue({ code: 'custom', path: ['category'], message: 'Zgjidhni kategorinë' });
    }
    if (v.mode === 'LOCATION' && !v.locationId) {
      ctx.addIssue({ code: 'custom', path: ['locationId'], message: 'Zgjidhni stallën' });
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
  name: z.string().trim().min(1, 'Shkruani emrin e vaksinës').max(120, 'Emri mund të ketë më së shumti 120 shkronja'),
  species: z.enum(SPECIES),
  repeatIntervalDays: z
    .number({ error: 'Shkruani numrin e ditëve' })
    .int('Shkruani një numër të plotë')
    .min(1, 'Minimumi 1 ditë')
    .max(3650, 'Maksimumi 3650 ditë')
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
  title: z.string().trim().min(1, 'Shkruani titullin').max(160, 'Titulli mund të ketë më së shumti 160 shkronja'),
});
export type DocumentEditValues = z.infer<typeof documentEditSchema>;
