/** API response shapes shared by server and client. Dates are "YYYY-MM-DD" strings. */
import type {
  AnimalStatus,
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
