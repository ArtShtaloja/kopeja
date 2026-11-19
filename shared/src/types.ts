/** API response shapes shared by server and client. Dates are "YYYY-MM-DD" strings. */
import type {
  AnimalStatus,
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

export interface CowListItem {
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

export interface CowDetail {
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

export interface CowLookupItem {
  id: number;
  earTag: string;
  name: string | null;
  category: CowCategory;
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
