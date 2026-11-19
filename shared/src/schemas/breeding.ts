import { z } from 'zod';
import { sq } from '../i18n/sq';
import { BREEDING_KINDS, CALVING_OUTCOMES, CHECK_RESULTS, INSEMINATION_TYPES, SEXES } from '../enums';
import { todayIso } from '../time';
import { idOrNull, moneyText, requiredDate, text } from './common';

export const breedingEventSchema = z
  .object({
    kind: z.enum(BREEDING_KINDS, { error: sq.validation.breeding.kind }),
    eventDate: requiredDate(sq.validation.date.enter).refine((d) => d <= todayIso(), sq.validation.date.future),
    notes: text(1000),
    // insemination
    inseminationType: z.enum(INSEMINATION_TYPES).nullable(),
    bullId: idOrNull,
    bullName: text(120),
    semenCode: text(80),
    technician: text(120),
    cost: moneyText,
    // pregnancy check
    checkResult: z.enum(CHECK_RESULTS).nullable(),
    // calving
    calvingOutcome: z.enum(CALVING_OUTCOMES).nullable(),
    calves: z.array(z.object({ sex: z.enum(SEXES), bornAlive: z.boolean() })).max(4, sq.validation.breeding.maxCalves(4)),
  })
  .superRefine((v, ctx) => {
    if (v.kind === 'INSEMINATION' && !v.inseminationType) {
      ctx.addIssue({ code: 'custom', path: ['inseminationType'], message: sq.validation.breeding.inseminationType });
    }
    if (v.kind === 'PREGNANCY_CHECK' && !v.checkResult) {
      ctx.addIssue({ code: 'custom', path: ['checkResult'], message: sq.validation.breeding.checkResult });
    }
    if (v.kind === 'CALVING') {
      if (!v.calvingOutcome) ctx.addIssue({ code: 'custom', path: ['calvingOutcome'], message: sq.validation.breeding.calvingOutcome });
      if (v.calves.length === 0) ctx.addIssue({ code: 'custom', path: ['calves'], message: sq.validation.breeding.addCalf });
    }
  });
export type BreedingEventValues = z.infer<typeof breedingEventSchema>;

/** Creating profiles for the calves of a calving. The ear tag is optional: empty = a temporary tag (PËRK-0001). */
export const createCalfProfilesSchema = z.object({
  calves: z
    .array(
      z.object({
        calfId: z.number().int().positive(),
        earTag: text(40),
        name: text(80),
      }),
    )
    .min(1, sq.validation.breeding.chooseCalf)
    .max(4),
});
export type CreateCalfProfilesValues = z.infer<typeof createCalfProfilesSchema>;

export const reminderActionSchema = z.object({
  key: z.string().trim().min(5).max(120),
  /** Only for snoozing. */
  days: z.number().int().refine((d) => [1, 3, 7].includes(d), sq.validation.breeding.snoozeDays).optional(),
});
