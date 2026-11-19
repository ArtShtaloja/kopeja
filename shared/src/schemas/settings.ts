import { z } from 'zod';
import { SPECIES } from '../enums';

export const locationSchema = z.object({
  name: z.string().trim().min(1, 'Shkruani emrin').max(80, 'Emri mund të ketë më së shumti 80 shkronja'),
});
export type LocationValues = z.infer<typeof locationSchema>;

export const breedSchema = z.object({
  name: z.string().trim().min(1, 'Shkruani emrin e racës').max(80, 'Emri mund të ketë më së shumti 80 shkronja'),
  species: z.enum(SPECIES),
});
export type BreedValues = z.infer<typeof breedSchema>;
