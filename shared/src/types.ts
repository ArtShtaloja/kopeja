/** API response shapes shared by server and client. Dates are "YYYY-MM-DD" strings. */
import type {
  AnimalStatus,
  BreedingKind,
  BreedingState,
  CalvingOutcome,
  CheckResult,
  InseminationType,
  ReminderType,
  FeedLogKind,
  DocType,
  HealthKind,
  WithdrawalProduct,
  BreedingDisplayStatus,
  CowCategory,
  CowPurpose,
  FlockPurpose,
  FlockStatus,
  Origin,
  Sex,
  Species,
} from './enums';

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UserDTO {
  id: number;
  email: string;
  ownerName: string;
  farmName: string;
}

export interface LocationDTO {
  id: number;
  name: string;
  cowCount: number;
  flockCount: number;
}

export interface BreedDTO {
  id: number;
  name: string;
  species: Species;
}

/** Everything the forms and filters need to build dropdowns. */
export interface ListsDTO {
  locations: { id: number; name: string }[];
  cowBreeds: string[];
  chickenBreeds: string[];
}

export interface ParentRef {
  id: number;
  earTag: string;
  name: string | null;
}

/** Everything the small status badges next to a cow need. Fields marked optional arrive in later phases. */
export interface CowBadgeData {
  /** True while the cow only has a generated placeholder tag ("Pa vathë"). */
  earTagIsTemporary: boolean;
  /** Set only while a milk withdrawal period is active (YYYY-MM-DD, last day to not sell milk). */
  withdrawalMilkUntil?: string | null;
  /** Set only while a meat withdrawal period is active. */
  withdrawalMeatUntil?: string | null;
  breedingStatus?: BreedingDisplayStatus | null;
  vaccineOverdue?: boolean;
}

export interface CowListItem extends CowBadgeData {
  id: number;
  earTag: string;
  name: string | null;
  category: CowCategory;
  sex: Sex;
  breed: string | null;
  dateOfBirth: string | null;
  status: AnimalStatus;
  purpose: CowPurpose;
  locationName: string | null;
  mainPhotoId: number | null;
}

export interface CowPhotoDTO {
  id: number;
  sortOrder: number;
}

export interface CowDetail extends CowBadgeData {
  id: number;
  earTag: string;
  /** Breeding dates and state (females only). */
  breeding: BreedingStatusDTO | null;
  name: string | null;
  category: CowCategory;
  sex: Sex;
  breed: string | null;
  dateOfBirth: string | null;
  colorMarkings: string | null;
  purpose: CowPurpose;
  locationId: number | null;
  locationName: string | null;
  origin: Origin;
  purchaseDate: string | null;
  seller: string | null;
  purchasePrice: number | null;
  mother: ParentRef | null;
  motherEarTag: string | null;
  father: ParentRef | null;
  fatherEarTag: string | null;
  registrationNumber: string | null;
  notes: string | null;
  status: AnimalStatus;
  statusDate: string | null;
  statusReason: string | null;
  salePrice: number | null;
  photos: CowPhotoDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface CowEventDTO {
  id: string;
  type: string;
  eventDate: string;
  data: Record<string, unknown>;
}

/** Same shape as a cow timeline entry. */
export type FlockEventDTO = CowEventDTO;

export interface CowLookupItem {
  id: number;
  earTag: string;
  name: string | null;
  category: CowCategory;
  status: AnimalStatus;
}

export interface FlockDTO {
  id: number;
  name: string;
  breed: string | null;
  purpose: FlockPurpose;
  acquiredDate: string | null;
  startingCount: number;
  currentCount: number;
  locationId: number | null;
  locationName: string | null;
  hasPhoto: boolean;
  notes: string | null;
  status: FlockStatus;
  mortalityTotal: number;
  /** Only while an egg / meat withdrawal period is active. */
  withdrawalEggsUntil?: string | null;
  withdrawalMeatUntil?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MortalityDTO {
  id: number;
  date: string;
  count: number;
  cause: string | null;
}

export interface RecentAnimal {
  kind: 'cow' | 'flock';
  id: number;
  title: string;
  subtitle: string;
  photoId: number | null; // cow photo id or flock id when hasPhoto
  createdAt: string;
}

export interface DashboardDTO {
  cowsByCategory: Record<CowCategory, number>;
  totalActiveCows: number;
  totalChickens: number;
  flockCount: number;
  recentAnimals: RecentAnimal[];
}

// ------------------------------------------------------------------ health + documents

export interface AnimalRef {
  kind: 'cow' | 'flock';
  id: number;
  /** "Bardha · XK-10420003" or the flock name. */
  label: string;
  /** Cows: main photo id; flocks: flock id when it has a photo. */
  photoId: number | null;
  active: boolean;
}

export interface DocumentDTO {
  id: number;
  title: string;
  docType: DocType;
  docDate: string | null;
  notes: string | null;
  originalName: string;
  mime: string;
  sizeBytes: number;
  hasThumb: boolean;
  healthRecordId: number | null;
  /** Set for documents that were attached to a vaccine / treatment record. */
  healthRecord: { id: number; kind: HealthKind; recordDate: string; label: string } | null;
  createdAt: string;
}

export interface HealthRecordDTO {
  id: number;
  kind: HealthKind;
  animal: AnimalRef;
  recordDate: string;
  vaccineTemplateId: number | null;
  vaccineName: string | null;
  batchNumber: string | null;
  nextDueDate: string | null;
  dose: string | null;
  vetName: string | null;
  cost: number | null;
  notes: string | null;
  diagnosis: string | null;
  treatment: string | null;
  medicine: string | null;
  duration: string | null;
  withdrawalMilkDays: number | null;
  withdrawalEggsDays: number | null;
  withdrawalMeatDays: number | null;
  withdrawalMilkUntil: string | null;
  withdrawalEggsUntil: string | null;
  withdrawalMeatUntil: string | null;
  bulkGroupId: string | null;
  documents: DocumentDTO[];
  createdAt: string;
}

export interface VaccineTemplateDTO {
  id: number;
  name: string;
  species: Species;
  repeatIntervalDays: number | null;
  notes: string | null;
}

export interface DueVaccineDTO {
  recordId: number;
  animal: AnimalRef;
  vaccineName: string;
  nextDueDate: string;
  /** Negative = overdue by that many days. */
  daysUntil: number;
}

export interface WithdrawalDTO {
  recordId: number;
  animal: AnimalRef;
  product: WithdrawalProduct;
  until: string;
}

/** Data for the three sections at the top of the Shëndeti page. All lists only contain active animals. */
export interface HealthSummaryDTO {
  overdue: DueVaccineDTO[];
  upcoming: DueVaccineDTO[];
  withdrawals: WithdrawalDTO[];
  /** Total counts (the lists above are capped). */
  counts: { overdue: number; upcoming: number; withdrawals: number };
}

export interface BulkVaccinationResult {
  groupId: string;
  count: number;
}

/** Preview of who a bulk selection would reach (active cows only). */
export interface BulkPreviewDTO {
  count: number;
  skippedInactive: number;
}

// ------------------------------------------------------------------ feeding

export interface FeedTypeDTO {
  id: number;
  name: string;
  unit: string;
  pricePerKg: number | null;
  /** Number of plans that use this feed. */
  planCount: number;
}

export interface FeedingPlanItemDTO {
  feedTypeId: number;
  feedTypeName: string;
  /** kg per animal per day (chickens: kg per hen per day). */
  dailyAmount: number;
  pricePerKg: number | null;
}

export interface FeedingPlanDTO {
  id: number;
  name: string;
  species: Species;
  notes: string | null;
  archived: boolean;
  items: FeedingPlanItemDTO[];
  /** Animals / flocks currently on this plan. */
  assignedCount: number;
  /** Cost per animal per day, when every feed has a price. */
  dailyCostPerAnimal: number | null;
}

export interface FeedingAssignmentDTO {
  id: number;
  planId: number;
  planName: string;
  startDate: string;
  /** Null = still active. */
  endDate: string | null;
}

export interface FeedingLogDTO {
  id: number;
  logDate: string;
  kind: FeedLogKind;
  feedTypeId: number | null;
  feedTypeName: string | null;
  /** Signed kg: + extra, - less than planned. */
  deltaAmount: number | null;
  notes: string | null;
}

/** Data for the "Ushqimi" tab of a cow or flock. */
export interface AnimalFeedingDTO {
  current: (FeedingAssignmentDTO & { plan: FeedingPlanDTO }) | null;
  history: FeedingAssignmentDTO[];
  logs: FeedingLogDTO[];
  /** True when "Sot u ushqyen sipas planit" was already tapped today. */
  fedToday: boolean;
  /** Flocks only: the daily total for the whole flock (per-hen amount x current hens), per feed. */
  flockDailyTotals?: { feedTypeName: string; kg: number }[];
}

export interface FeedingTotalRow {
  feedTypeId: number;
  feedTypeName: string;
  kgPerDay: number;
  kgPerMonth: number;
  /** Null when this feed has no price. */
  costPerDay: number | null;
  costPerMonth: number | null;
}

export interface FeedingOverviewDTO {
  plans: (FeedingPlanDTO & { animals: AnimalRef[]; animalsTotal: number })[];
  totals: FeedingTotalRow[];
  /** Null when at least one used feed has no price. */
  dailyCost: number | null;
  monthlyCost: number | null;
  animalsOnPlan: number;
  /** Active animals that have no plan yet. */
  withoutPlan: { cows: number; flocks: number };
  /** Number of active animals that were marked as fed today. */
  fedToday: number;
}

// ------------------------------------------------------------------ milk

export interface MilkSheetCow {
  id: number;
  earTag: string;
  name: string | null;
  category: CowCategory;
  locationName: string | null;
  photoId: number | null;
  morningL: number | null;
  eveningL: number | null;
  totalL: number | null;
  /** Total of the day before (null when none). */
  yesterdayL: number | null;
  /** Milk withdrawal active on this date: the milk must not be sold. */
  withdrawalUntil: string | null;
}

export interface MilkSheetDTO {
  date: string;
  cows: MilkSheetCow[];
  farmTotal: { totalL: number; notes: string | null } | null;
  /** Sum of the per-cow entries on this date. */
  cowsSumL: number;
  yesterdaySumL: number;
}

export interface MilkPoint {
  date: string;
  morningL: number | null;
  eveningL: number | null;
  totalL: number;
}

export interface MilkSeriesDTO {
  days: number;
  points: MilkPoint[];
  averageL: number | null;
  best: { date: string; totalL: number } | null;
  entries: number;
}

export interface MilkFarmDay {
  date: string;
  totalL: number;
  /** MANUAL = the farm total typed for that day (takes precedence), COWS = sum of per-cow entries. */
  source: 'MANUAL' | 'COWS';
  cowsRecorded: number;
}

export interface MilkFarmDTO {
  from: string;
  to: string;
  daily: MilkFarmDay[];
  monthly: { month: string; totalL: number; days: number; averagePerDayL: number }[];
}

// ------------------------------------------------------------------ eggs

export interface EggSheetFlock {
  id: number;
  name: string;
  currentCount: number;
  locationName: string | null;
  photoId: number | null;
  eggsTotal: number | null;
  eggsBroken: number | null;
  yesterdayTotal: number | null;
  /** Egg withdrawal active on this date: the eggs must not be sold. */
  withdrawalUntil: string | null;
}

export interface EggSheetDTO {
  date: string;
  flocks: EggSheetFlock[];
}

export interface EggPoint {
  date: string;
  eggsTotal: number;
  eggsBroken: number;
  hensCount: number;
  /** Eggs per hen, in percent (e.g. 87.5). */
  ratePct: number | null;
}

export interface EggSeriesDTO {
  days: number;
  points: EggPoint[];
  averageRatePct: number | null;
  best: { date: string; eggsTotal: number } | null;
  entries: number;
}

export interface EggFarmDTO {
  from: string;
  to: string;
  daily: { date: string; eggsTotal: number; eggsBroken: number; flocksRecorded: number }[];
}

// ------------------------------------------------------------------ weight

export interface WeightDTO {
  id: number;
  weighDate: string;
  weightKg: number;
  isEstimated: boolean;
  notes: string | null;
  /** Average daily gain since the previous weighing, kg/day. */
  gainPerDay: number | null;
}

export interface WeightSeriesDTO {
  /** Oldest first. */
  items: WeightDTO[];
  /** Average daily gain from the first to the last weighing. */
  averageGainPerDay: number | null;
  totalGainKg: number | null;
}

// ------------------------------------------------------------------ breeding

export interface BreedingStatusDTO {
  state: BreedingState;
  /** What the badge shows today (pregnant, inseminated, in heat, dry, not pregnant). */
  displayStatus: BreedingDisplayStatus | null;
  lastHeatDate: string | null;
  expectedCalvingDate: string | null;
  dryOffDate: string | null;
  nextHeatDate: string | null;
  /** Days until the expected calving (negative = overdue). */
  daysToCalving: number | null;
}

export interface CalfDTO {
  id: number;
  sex: Sex;
  bornAlive: boolean;
  /** The calf's own profile, once it has been created. */
  cow: { id: number; earTag: string; name: string | null; earTagIsTemporary: boolean } | null;
}

export interface BreedingEventDTO {
  id: number;
  kind: BreedingKind;
  eventDate: string;
  notes: string | null;
  inseminationType: InseminationType | null;
  bull: { id: number; label: string } | null;
  bullName: string | null;
  semenCode: string | null;
  technician: string | null;
  cost: number | null;
  checkResult: CheckResult | null;
  calvingOutcome: CalvingOutcome | null;
  /** The insemination a pregnancy check / calving belongs to. */
  inseminationId: number | null;
  calves: CalfDTO[];
}

export interface CowBreedingDTO {
  status: BreedingStatusDTO;
  /** Newest first. */
  events: BreedingEventDTO[];
}

export interface FamilyMember {
  id: number;
  earTag: string;
  name: string | null;
  category: CowCategory;
  dateOfBirth: string | null;
  status: AnimalStatus;
  photoId: number | null;
}

export interface FamilyDTO {
  mother: FamilyMember | null;
  motherEarTag: string | null;
  father: FamilyMember | null;
  fatherEarTag: string | null;
  children: (FamilyMember & { role: 'mother' | 'father' })[];
}

// ------------------------------------------------------------------ dashboard, reminders, search, config

export interface ReminderDTO {
  /** Identifies this reminder instance for "done" / "snooze". */
  key: string;
  type: ReminderType;
  severity: 'red' | 'amber' | 'info';
  animal: AnimalRef;
  dueDate: string | null;
  /** Negative = overdue. */
  daysUntil: number | null;
  /** Details for the text, e.g. vaccineName, product, until. */
  data: Record<string, string | number | null>;
}

export interface DashboardTodayDTO {
  reminders: ReminderDTO[];
  counts: Record<ReminderType, number>;
  milk: { todayL: number; yesterdayL: number; source: 'MANUAL' | 'COWS' | null };
  eggs: { today: number; yesterday: number };
  milk30: { date: string; totalL: number }[];
  eggs30: { date: string; eggsTotal: number }[];
}

export interface SearchResultDTO {
  cows: {
    id: number;
    earTag: string;
    earTagIsTemporary: boolean;
    name: string | null;
    category: CowCategory;
    status: AnimalStatus;
    photoId: number | null;
  }[];
  flocks: { id: number; name: string; currentCount: number; status: FlockStatus; photoId: number | null }[];
}

export interface AppConfigDTO {
  appUrl: string;
  tunnelUrl: string | null;
  /** True when QR codes point to localhost, which a phone cannot open. */
  qrPointsToLocalhost: boolean;
}
