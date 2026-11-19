import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type {
  AnimalFeedingDTO,
  AppConfigDTO,
  CowBreedingDTO,
  DashboardTodayDTO,
  FamilyDTO,
  SearchResultDTO,
  CowDetail,
  EggFarmDTO,
  EggSeriesDTO,
  EggSheetDTO,
  FeedingOverviewDTO,
  FeedingPlanDTO,
  FeedTypeDTO,
  MilkFarmDTO,
  MilkSeriesDTO,
  MilkSheetDTO,
  WeightSeriesDTO,
  DocumentDTO,
  HealthRecordDTO,
  HealthSummaryDTO,
  VaccineTemplateDTO,
  CowEventDTO,
  CowListItem,
  DashboardDTO,
  FlockDTO,
  FlockEventDTO,
  ListsDTO,
  MortalityDTO,
  Paged,
} from '@kopeja/shared';
import { api } from './api';

type Params = Record<string, string | number | boolean | null | undefined>;

export const keys = {
  lists: ['lists'] as const,
  dashboard: ['dashboard'] as const,
  cows: ['cows'] as const,
  cowList: (p: Params) => ['cows', 'list', p] as const,
  cow: (id: number) => ['cows', 'detail', id] as const,
  cowEvents: (id: number) => ['cows', 'events', id] as const,
  flocks: ['flocks'] as const,
  flockList: (p: Params) => ['flocks', 'list', p] as const,
  flock: (id: number) => ['flocks', 'detail', id] as const,
  mortality: (id: number) => ['flocks', 'mortality', id] as const,
  flockEvents: (id: number) => ['flocks', 'events', id] as const,
  locations: ['settings', 'locations'] as const,
  breeds: ['settings', 'breeds'] as const,
  health: ['health'] as const,
  healthList: (p: Params) => ['health', 'list', p] as const,
  healthSummary: ['health', 'summary'] as const,
  healthVets: ['health', 'vets'] as const,
  vaccineTemplates: ['settings', 'vaccine-templates'] as const,
  documents: (kind: 'cow' | 'flock', id: number) => ['documents', kind, id] as const,
  feedTypes: ['settings', 'feed-types'] as const,
  feeding: ['feeding'] as const,
  feedingPlans: ['feeding', 'plans'] as const,
  feedingOverview: ['feeding', 'overview'] as const,
  animalFeeding: (kind: 'cow' | 'flock', id: number) => ['feeding', 'animal', kind, id] as const,
  milk: ['milk'] as const,
  milkSheet: (date: string) => ['milk', 'sheet', date] as const,
  milkFarm: (from: string, to: string) => ['milk', 'farm', from, to] as const,
  milkCow: (id: number, days: number) => ['milk', 'cow', id, days] as const,
  eggs: ['eggs'] as const,
  eggSheet: (date: string) => ['eggs', 'sheet', date] as const,
  eggFarm: (from: string, to: string) => ['eggs', 'farm', from, to] as const,
  eggFlock: (id: number, days: number) => ['eggs', 'flock', id, days] as const,
  weights: (cowId: number) => ['weights', cowId] as const,
  breeding: (cowId: number) => ['breeding', cowId] as const,
  family: (cowId: number) => ['cows', 'family', cowId] as const,
  dashboardToday: ['dashboard', 'today'] as const,
  search: (q: string) => ['search', q] as const,
  config: ['config'] as const,
};

/** Dropdown data: stalls/locations and breed lists (built-in + custom). */
export function useLists() {
  return useQuery({ queryKey: keys.lists, queryFn: () => api.get<ListsDTO>('/lists'), staleTime: 60_000 });
}

export function useDashboard() {
  return useQuery({ queryKey: keys.dashboard, queryFn: () => api.get<DashboardDTO>('/dashboard') });
}

export function useCowList(params: Params) {
  return useQuery({
    queryKey: keys.cowList(params),
    queryFn: () => api.get<Paged<CowListItem>>('/cows', params),
    placeholderData: keepPreviousData,
  });
}

export function useCow(id: number | null) {
  return useQuery({
    queryKey: keys.cow(id ?? 0),
    queryFn: () => api.get<CowDetail>(`/cows/${id}`),
    enabled: id !== null,
  });
}

export function useCowEvents(id: number, enabled = true) {
  return useQuery({
    queryKey: keys.cowEvents(id),
    queryFn: () => api.get<CowEventDTO[]>(`/cows/${id}/events`),
    enabled,
  });
}

export function useFlockList(params: Params) {
  return useQuery({
    queryKey: keys.flockList(params),
    queryFn: () => api.get<Paged<FlockDTO>>('/flocks', params),
    placeholderData: keepPreviousData,
  });
}

export function useFlock(id: number) {
  return useQuery({ queryKey: keys.flock(id), queryFn: () => api.get<FlockDTO>(`/flocks/${id}`) });
}

/** Timeline of a flock (registration, edits, archive, mortality, ...). */
export function useFlockEvents(flockId: number) {
  return useQuery({
    queryKey: keys.flockEvents(flockId),
    queryFn: () => api.get<FlockEventDTO[]>(`/flocks/${flockId}/events`),
  });
}

export function useMortality(flockId: number) {
  return useQuery({
    queryKey: keys.mortality(flockId),
    queryFn: () => api.get<MortalityDTO[]>(`/flocks/${flockId}/mortality`),
  });
}

/** URL of a protected image. The browser sends the session cookie automatically. */
export const cowPhotoUrl = (id: number, thumb = false) => `/api/files/cow-photos/${id}${thumb ? '/thumb' : ''}`;
export const flockPhotoUrl = (id: number, thumb = false) => `/api/files/flocks/${id}${thumb ? '/thumb' : ''}`;

// ------------------------------------------------------------------ Phase 2: health + documents

export function useHealthRecords(params: Params, enabled = true) {
  return useQuery({
    queryKey: keys.healthList(params),
    queryFn: () => api.get<Paged<HealthRecordDTO>>('/health', params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Overdue / upcoming vaccines and animals under withdrawal (active animals only). */
export function useHealthSummary() {
  return useQuery({ queryKey: keys.healthSummary, queryFn: () => api.get<HealthSummaryDTO>('/health/summary') });
}

export function useHealthVets() {
  return useQuery({ queryKey: keys.healthVets, queryFn: () => api.get<string[]>('/health/vets'), staleTime: 60_000 });
}

export function useVaccineTemplates() {
  return useQuery({
    queryKey: keys.vaccineTemplates,
    queryFn: () => api.get<VaccineTemplateDTO[]>('/settings/vaccine-templates'),
    staleTime: 60_000,
  });
}

/** All documents of a cow or flock, including files attached to its vaccines and treatments. */
export function useAnimalDocuments(kind: 'cow' | 'flock', id: number) {
  return useQuery({
    queryKey: keys.documents(kind, id),
    queryFn: () => api.get<DocumentDTO[]>(`/${kind === 'cow' ? 'cows' : 'flocks'}/${id}/documents`),
  });
}

// ------------------------------------------------------------------ Phase 3: feeding, milk, eggs, weight

export function useFeedTypes() {
  return useQuery({ queryKey: keys.feedTypes, queryFn: () => api.get<FeedTypeDTO[]>('/settings/feed-types'), staleTime: 60_000 });
}

export function useFeedingPlans() {
  return useQuery({ queryKey: keys.feedingPlans, queryFn: () => api.get<FeedingPlanDTO[]>('/feeding/plans') });
}

export function useFeedingOverview() {
  return useQuery({ queryKey: keys.feedingOverview, queryFn: () => api.get<FeedingOverviewDTO>('/feeding/overview') });
}

export function useAnimalFeeding(kind: 'cow' | 'flock', id: number) {
  return useQuery({ queryKey: keys.animalFeeding(kind, id), queryFn: () => api.get<AnimalFeedingDTO>(`/feeding/animal/${kind}/${id}`) });
}

/** Cows to milk on `date` with their existing values, yesterday's values and withdrawal warnings. */
export function useMilkSheet(date: string) {
  return useQuery({ queryKey: keys.milkSheet(date), queryFn: () => api.get<MilkSheetDTO>('/milk/sheet', { date }) });
}

export function useMilkFarm(from: string, to: string) {
  return useQuery({ queryKey: keys.milkFarm(from, to), queryFn: () => api.get<MilkFarmDTO>('/milk/farm', { from, to }) });
}

export function useMilkCow(id: number, days: 30 | 90 | 365) {
  return useQuery({ queryKey: keys.milkCow(id, days), queryFn: () => api.get<MilkSeriesDTO>(`/milk/cow/${id}`, { days }) });
}

export function useEggSheet(date: string) {
  return useQuery({ queryKey: keys.eggSheet(date), queryFn: () => api.get<EggSheetDTO>('/eggs/sheet', { date }) });
}

export function useEggFarm(from: string, to: string) {
  return useQuery({ queryKey: keys.eggFarm(from, to), queryFn: () => api.get<EggFarmDTO>('/eggs/farm', { from, to }) });
}

export function useEggFlock(id: number, days: 30 | 90 | 365) {
  return useQuery({ queryKey: keys.eggFlock(id, days), queryFn: () => api.get<EggSeriesDTO>(`/eggs/flock/${id}`, { days }) });
}

export function useWeights(cowId: number) {
  return useQuery({ queryKey: keys.weights(cowId), queryFn: () => api.get<WeightSeriesDTO>(`/weights/cow/${cowId}`) });
}

// ------------------------------------------------------------------ Phase 4: breeding, dashboard, search, config

/** Breeding status (dates, state) and the timeline of breeding events of a cow. */
export function useCowBreeding(cowId: number, enabled = true) {
  return useQuery({ queryKey: keys.breeding(cowId), queryFn: () => api.get<CowBreedingDTO>(`/breeding/cow/${cowId}`), enabled });
}

/** Mother, father and children of a cow. */
export function useCowFamily(cowId: number) {
  return useQuery({ queryKey: keys.family(cowId), queryFn: () => api.get<FamilyDTO>(`/cows/${cowId}/family`) });
}

/** The "Sot" part of the dashboard: reminders, today's milk and eggs, 30-day charts. */
export function useDashboardToday() {
  return useQuery({ queryKey: keys.dashboardToday, queryFn: () => api.get<DashboardTodayDTO>('/dashboard/today') });
}

/** Header search: cows by ear tag or name, flocks by name. */
export function useSearch(q: string) {
  return useQuery({
    queryKey: keys.search(q),
    queryFn: () => api.get<SearchResultDTO>('/search', { q }),
    enabled: q.trim().length > 0,
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
}

/** APP_URL etc. (QR codes point to APP_URL; `qrPointsToLocalhost` means a phone cannot open them). */
export function useAppConfig() {
  return useQuery({ queryKey: keys.config, queryFn: () => api.get<AppConfigDTO>('/config'), staleTime: 5 * 60_000 });
}

export const qrUrl = (kind: 'cow' | 'flock', id: number, size = 300, download = false) =>
  `/api/qr/${kind}/${id}?size=${size}${download ? '&download=1' : ''}`;
