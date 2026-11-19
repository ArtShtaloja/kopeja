import type {
  AnimalStatus,
  DocType,
  HealthKind,
  WithdrawalProduct,
  CowCategory,
  CowEventType,
  CowPurpose,
  FlockPurpose,
  FlockStatus,
  Origin,
  Sex,
  Species,
} from './enums';

/** Albanian UI labels for every enum value. */

export const CATEGORY_LABELS: Record<CowCategory, string> = {
  COW: 'Lopë',
  HEIFER: 'Mëshqerrë',
  CALF: 'Viç',
  BULL: 'Dem',
};

export const CATEGORY_LABELS_PLURAL: Record<CowCategory, string> = {
  COW: 'Lopë',
  HEIFER: 'Mëshqerra',
  CALF: 'Viça',
  BULL: 'Dema',
};

export const SEX_LABELS: Record<Sex, string> = {
  FEMALE: 'Femër',
  MALE: 'Mashkull',
};

export const COW_PURPOSE_LABELS: Record<CowPurpose, string> = {
  MILK: 'Qumësht',
  MEAT: 'Mish',
  BOTH: 'Të dyja',
};

export const FLOCK_PURPOSE_LABELS: Record<FlockPurpose, string> = {
  EGGS: 'Vezë',
  MEAT: 'Mish',
  BOTH: 'Të dyja',
};

export const ORIGIN_LABELS: Record<Origin, string> = {
  BORN_ON_FARM: 'Lindur në fermë',
  BOUGHT: 'Blerë',
};

export const STATUS_LABELS: Record<AnimalStatus, string> = {
  ACTIVE: 'Aktive',
  SOLD: 'E shitur',
  DEAD: 'Ngordhur',
  SLAUGHTERED: 'Therur',
};

export const FLOCK_STATUS_LABELS: Record<FlockStatus, string> = {
  ACTIVE: 'Aktive',
  ARCHIVED: 'E arkivuar',
};

export const SPECIES_LABELS: Record<Species, string> = {
  COW: 'Lopë',
  CHICKEN: 'Pula',
};

export const EVENT_LABELS: Record<CowEventType | 'BIRTH' | 'PURCHASE', string> = {
  BIRTH: 'Lindja',
  PURCHASE: 'Blerja',
  REGISTERED: 'U shtua në sistem',
  UPDATED: 'U ndryshuan të dhënat',
  STATUS_CHANGED: 'Ndryshim statusi',
  LOCATION_CHANGED: 'Ndryshim vendndodhjeje',
  CATEGORY_CHANGED: 'Ndryshim kategorie',
  PHOTO_ADDED: 'U shtua foto',
};

export const STATUS_FILTER_LABELS = {
  ACTIVE: 'Aktive',
  ARCHIVE: 'Arkiva (të gjitha)',
  SOLD: 'Të shitura',
  DEAD: 'Ngordhur',
  SLAUGHTERED: 'Therur',
  ALL: 'Të gjitha',
} as const;

export function toOptions<T extends string>(labels: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

export const HEALTH_KIND_LABELS: Record<HealthKind, string> = {
  VACCINATION: 'Vaksinë',
  TREATMENT: 'Trajtim',
  VET_VISIT: 'Vizitë te veterineri',
};

export const HEALTH_KIND_LABELS_PLURAL: Record<HealthKind, string> = {
  VACCINATION: 'Vaksina',
  TREATMENT: 'Trajtime',
  VET_VISIT: 'Vizita te veterineri',
};

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  PASSPORT: 'Pasaportë',
  REGISTRATION: 'Regjistrim',
  PURCHASE: 'Dokumente blerjeje',
  HEALTH: 'Dokument shëndetësor',
  OTHER: 'Tjetër',
};

export const WITHDRAWAL_LABELS: Record<WithdrawalProduct, string> = {
  MILK: 'qumështin',
  EGGS: 'vezët',
  MEAT: 'mishin',
};
