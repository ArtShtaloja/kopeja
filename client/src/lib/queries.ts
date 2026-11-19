import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type {
  CowDetail,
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
