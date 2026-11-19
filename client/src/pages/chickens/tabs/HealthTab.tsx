import type { FlockDTO } from '@kopeja/shared';
import { AnimalHealthTab } from '@/pages/health/AnimalHealthTab';
import type { WithdrawalEntry } from '@/pages/health/healthUtils';

/** Vaccines and treatments of a flock, with the egg / meat withdrawal warning. */
export function HealthTab({ flock }: { flock: FlockDTO }) {
  const withdrawals: WithdrawalEntry[] = [];
  if (flock.withdrawalEggsUntil) withdrawals.push({ product: 'EGGS', until: flock.withdrawalEggsUntil });
  if (flock.withdrawalMeatUntil) withdrawals.push({ product: 'MEAT', until: flock.withdrawalMeatUntil });
  return <AnimalHealthTab animal={{ kind: 'flock', id: flock.id, label: flock.name }} withdrawals={withdrawals} />;
}
