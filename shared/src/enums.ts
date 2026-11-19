/** Enum-like constants shared by server and client. Values match the Prisma enums. */

export const COW_CATEGORIES = ['COW', 'HEIFER', 'CALF', 'BULL'] as const;
export type CowCategory = (typeof COW_CATEGORIES)[number];

export const SEXES = ['FEMALE', 'MALE'] as const;
export type Sex = (typeof SEXES)[number];

export const COW_PURPOSES = ['MILK', 'MEAT', 'BOTH'] as const;
export type CowPurpose = (typeof COW_PURPOSES)[number];

export const FLOCK_PURPOSES = ['EGGS', 'MEAT', 'BOTH'] as const;
export type FlockPurpose = (typeof FLOCK_PURPOSES)[number];

export const ORIGINS = ['BORN_ON_FARM', 'BOUGHT'] as const;
export type Origin = (typeof ORIGINS)[number];

export const ANIMAL_STATUSES = ['ACTIVE', 'SOLD', 'DEAD', 'SLAUGHTERED'] as const;
export type AnimalStatus = (typeof ANIMAL_STATUSES)[number];

export const FLOCK_STATUSES = ['ACTIVE', 'ARCHIVED'] as const;
export type FlockStatus = (typeof FLOCK_STATUSES)[number];

export const SPECIES = ['COW', 'CHICKEN'] as const;
export type Species = (typeof SPECIES)[number];

/** Filter values accepted by the cow list "status" parameter. */
export const COW_STATUS_FILTERS = ['ACTIVE', 'ARCHIVE', 'SOLD', 'DEAD', 'SLAUGHTERED', 'ALL'] as const;
export type CowStatusFilter = (typeof COW_STATUS_FILTERS)[number];

export const COW_SORT_FIELDS = ['earTag', 'name', 'category', 'age', 'status', 'createdAt'] as const;
export type CowSortField = (typeof COW_SORT_FIELDS)[number];

export const FLOCK_SORT_FIELDS = ['name', 'currentCount', 'acquiredDate', 'createdAt'] as const;
export type FlockSortField = (typeof FLOCK_SORT_FIELDS)[number];

export const COW_EVENT_TYPES = [
  'REGISTERED',
  'UPDATED',
  'STATUS_CHANGED',
  'LOCATION_CHANGED',
  'CATEGORY_CHANGED',
  'PHOTO_ADDED',
] as const;
export type CowEventType = (typeof COW_EVENT_TYPES)[number];

/** Built-in breeds. Custom breeds added in Settings are appended to these. */
export const COW_BREEDS = [
  'Simental',
  'Holstein-Friesian',
  'Montbéliarde',
  'Brown Swiss',
  'Busha',
  'Tjetër',
] as const;

export const CHICKEN_BREEDS = [
  'Lohmann Brown',
  'ISA Brown',
  'Hy-Line',
  'Rhode Island Red',
  'Broiler (Ross)',
  'Vendase',
  'Tjetër',
] as const;

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MAX_PHOTOS_PER_COW = 12;
