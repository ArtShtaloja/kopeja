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

export const FLOCK_EVENT_TYPES = ['REGISTERED', 'UPDATED', 'COUNT_CHANGED', 'ARCHIVED', 'RESTORED', 'PHOTO_CHANGED'] as const;
export type FlockEventType = (typeof FLOCK_EVENT_TYPES)[number];

/** Prefix of generated placeholder ear tags, e.g. PËRK-0001 ("përkohshme" = temporary). */
export const TEMP_TAG_PREFIX = 'PËRK-';

/** How a female cow's breeding state is shown (computed from her breeding events and today's date). */
export const BREEDING_DISPLAY_STATUSES = ['PREGNANT', 'INSEMINATED', 'NOT_PREGNANT', 'IN_HEAT', 'DRY'] as const;
export type BreedingDisplayStatus = (typeof BREEDING_DISPLAY_STATUSES)[number];

export const HEALTH_KINDS = ['VACCINATION', 'TREATMENT', 'VET_VISIT'] as const;
export type HealthKind = (typeof HEALTH_KINDS)[number];

export const DOC_TYPES = ['PASSPORT', 'REGISTRATION', 'PURCHASE', 'HEALTH', 'OTHER'] as const;
export type DocType = (typeof DOC_TYPES)[number];

/** Products a withdrawal period (karenca) applies to. Cows: milk + meat. Flocks: eggs + meat. */
export const WITHDRAWAL_PRODUCTS = ['MILK', 'EGGS', 'MEAT'] as const;
export type WithdrawalProduct = (typeof WITHDRAWAL_PRODUCTS)[number];

export const BULK_MODES = ['IDS', 'CATEGORY', 'LOCATION'] as const;
export type BulkMode = (typeof BULK_MODES)[number];

export const FEED_LOG_KINDS = ['AS_PLAN', 'EXCEPTION'] as const;
export type FeedLogKind = (typeof FEED_LOG_KINDS)[number];

export const ASSIGN_MODES = ['COWS', 'CATEGORY', 'LOCATION', 'FLOCKS'] as const;
export type AssignMode = (typeof ASSIGN_MODES)[number];

/** Cows that can be milked: females of these categories with purpose milk or both. */
export const MILKING_CATEGORIES = ['COW', 'HEIFER'] as const;

export const BREEDING_KINDS = ['HEAT', 'INSEMINATION', 'PREGNANCY_CHECK', 'CALVING'] as const;
export type BreedingKind = (typeof BREEDING_KINDS)[number];

export const INSEMINATION_TYPES = ['ARTIFICIAL', 'NATURAL'] as const;
export type InseminationType = (typeof INSEMINATION_TYPES)[number];

export const CHECK_RESULTS = ['POSITIVE', 'NEGATIVE'] as const;
export type CheckResult = (typeof CHECK_RESULTS)[number];

export const CALVING_OUTCOMES = ['NORMAL', 'DIFFICULT', 'VET_ASSISTED'] as const;
export type CalvingOutcome = (typeof CALVING_OUTCOMES)[number];

/** Cached state stored on the cow (before today's date is taken into account). */
export const BREEDING_STATES = ['NONE', 'NOT_PREGNANT', 'INSEMINATED', 'PREGNANT'] as const;
export type BreedingState = (typeof BREEDING_STATES)[number];

/** Breeding rules (days). */
export const GESTATION_DAYS = 283;
export const DRY_OFF_DAYS_BEFORE_CALVING = 60;
export const HEAT_CYCLE_DAYS = 21;

export const REMINDER_TYPES = [
  'VACCINE_OVERDUE',
  'VACCINE_SOON',
  'CALVING_SOON',
  'DRY_OFF',
  'HEAT_SOON',
  'WITHDRAWAL',
  'NO_EAR_TAG',
] as const;
export type ReminderType = (typeof REMINDER_TYPES)[number];
