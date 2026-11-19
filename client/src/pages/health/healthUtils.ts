import type { QueryClient } from '@tanstack/react-query';
import { Pill, Stethoscope, Syringe, type LucideIcon } from 'lucide-react';
import {
  diffDays,
  isWithdrawalActive,
  type AnimalRef,
  type HealthKind,
  type HealthRecordDTO,
  type WithdrawalProduct,
  vaccineKey,
} from '@kopeja/shared';

export interface AnimalTarget {
  kind: 'cow' | 'flock';
  id: number;
  label: string;
}

export const KIND_META: Record<HealthKind, { icon: LucideIcon; bubble: string }> = {
  VACCINATION: { icon: Syringe, bubble: 'bg-forest-100 text-forest-700' },
  TREATMENT: { icon: Pill, bubble: 'bg-earth-100 text-earth-700' },
  VET_VISIT: { icon: Stethoscope, bubble: 'bg-sky-100 text-sky-800' },
};

export const animalHref = (a: Pick<AnimalRef, 'kind' | 'id'>) => (a.kind === 'cow' ? `/lopet/${a.id}` : `/pulat/${a.id}`);

export const speciesOf = (kind: 'cow' | 'flock') => (kind === 'cow' ? ('COW' as const) : ('CHICKEN' as const));

/** Query-key roots that show health-related data: all of them are refreshed after a change. */
const HEALTH_ROOTS = new Set(['cows', 'flocks', 'health', 'documents', 'dashboard']);

export function invalidateHealth(qc: QueryClient) {
  return qc.invalidateQueries({ predicate: (q) => HEALTH_ROOTS.has(String(q.queryKey[0])) });
}

export interface WithdrawalEntry {
  product: WithdrawalProduct;
  until: string;
}

/** Withdrawal end dates stored on a record (milk/eggs/meat). */
export function recordWithdrawals(r: HealthRecordDTO): WithdrawalEntry[] {
  const out: WithdrawalEntry[] = [];
  if (r.withdrawalMilkUntil) out.push({ product: 'MILK', until: r.withdrawalMilkUntil });
  if (r.withdrawalEggsUntil) out.push({ product: 'EGGS', until: r.withdrawalEggsUntil });
  if (r.withdrawalMeatUntil) out.push({ product: 'MEAT', until: r.withdrawalMeatUntil });
  return out;
}

/** Only the withdrawal periods that have not ended yet. */
export function activeOnly(items: WithdrawalEntry[], today: string): WithdrawalEntry[] {
  return items.filter((w) => isWithdrawalActive(w.until, today));
}

export type DueState = 'overdue' | 'soon' | 'ok';

export function dueState(nextDueDate: string, today: string): { state: DueState; days: number } {
  const days = diffDays(today, nextDueDate);
  return { state: days < 0 ? 'overdue' : days <= 30 ? 'soon' : 'ok', days };
}

/** Ids of the newest record of every vaccine (per animal) among `records` (same rule as the server). */
export function latestVaccineIds(records: HealthRecordDTO[]): Set<number> {
  const best = new Map<string, HealthRecordDTO>();
  for (const r of records) {
    if (r.kind !== 'VACCINATION') continue;
    const key = `${r.animal.kind}${r.animal.id}|${vaccineKey(r.vaccineTemplateId, r.vaccineName)}`;
    const cur = best.get(key);
    if (!cur || r.recordDate > cur.recordDate || (r.recordDate === cur.recordDate && r.id > cur.id)) best.set(key, r);
  }
  return new Set([...best.values()].map((r) => r.id));
}

export const recordTitle = (r: HealthRecordDTO): string =>
  r.kind === 'VACCINATION' ? (r.vaccineName ?? '') : (r.diagnosis ?? r.medicine ?? '');
