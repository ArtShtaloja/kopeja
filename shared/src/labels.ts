import { sq } from './i18n/sq';
import type {
  AnimalStatus,
  BreedingDisplayStatus,
  BreedingKind,
  CalvingOutcome,
  CheckResult,
  CowCategory,
  CowEventType,
  CowPurpose,
  DocType,
  FlockPurpose,
  FlockStatus,
  HealthKind,
  InseminationType,
  Origin,
  ReminderType,
  Sex,
  Species,
  WithdrawalProduct,
} from './enums';

/**
 * Albanian UI labels for every enum value. The texts themselves live in `i18n/sq.labels.ts`
 * (`sq.labels`); these constants keep the names the rest of the code already uses.
 */

export const CATEGORY_LABELS: Record<CowCategory, string> = sq.labels.category;
export const CATEGORY_LABELS_PLURAL: Record<CowCategory, string> = sq.labels.categoryPlural;
export const SEX_LABELS: Record<Sex, string> = sq.labels.sex;
export const COW_PURPOSE_LABELS: Record<CowPurpose, string> = sq.labels.cowPurpose;
export const FLOCK_PURPOSE_LABELS: Record<FlockPurpose, string> = sq.labels.flockPurpose;
export const ORIGIN_LABELS: Record<Origin, string> = sq.labels.origin;
export const STATUS_LABELS: Record<AnimalStatus, string> = sq.labels.status;
export const FLOCK_STATUS_LABELS: Record<FlockStatus, string> = sq.labels.flockStatus;
export const SPECIES_LABELS: Record<Species, string> = sq.labels.species;
export const EVENT_LABELS: Record<CowEventType | 'BIRTH' | 'PURCHASE', string> = sq.labels.event;
export const STATUS_FILTER_LABELS = sq.labels.statusFilter;

export function toOptions<T extends string>(labels: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

export const HEALTH_KIND_LABELS: Record<HealthKind, string> = sq.labels.healthKind;
export const HEALTH_KIND_LABELS_PLURAL: Record<HealthKind, string> = sq.labels.healthKindPlural;
export const DOC_TYPE_LABELS: Record<DocType, string> = sq.labels.docType;
export const WITHDRAWAL_LABELS: Record<WithdrawalProduct, string> = sq.labels.withdrawal;
export const BREEDING_KIND_LABELS: Record<BreedingKind, string> = sq.labels.breedingKind;
export const INSEMINATION_TYPE_LABELS: Record<InseminationType, string> = sq.labels.inseminationType;
export const CHECK_RESULT_LABELS: Record<CheckResult, string> = sq.labels.checkResult;
export const CALVING_OUTCOME_LABELS: Record<CalvingOutcome, string> = sq.labels.calvingOutcome;
export const BREEDING_DISPLAY_LABELS: Record<BreedingDisplayStatus, string> = sq.labels.breedingDisplay;
export const REMINDER_TYPE_LABELS: Record<ReminderType, string> = sq.labels.reminderType;
