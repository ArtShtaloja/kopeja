import { z } from 'zod';
import { sq } from '../i18n/sq';
import { SPECIES } from '../enums';

export const locationSchema = z.object({
  name: z.string().trim().min(1, sq.validation.settings.enterName).max(80, sq.validation.nameMaxChars(80)),
});
export type LocationValues = z.infer<typeof locationSchema>;

export const breedSchema = z.object({
  name: z.string().trim().min(1, sq.validation.settings.breedName).max(80, sq.validation.nameMaxChars(80)),
  species: z.enum(SPECIES),
});
export type BreedValues = z.infer<typeof breedSchema>;
