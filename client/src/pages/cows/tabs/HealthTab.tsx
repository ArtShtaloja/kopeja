import type { CowDetail } from '@kopeja/shared';
import { AnimalHealthTab } from '@/pages/health/AnimalHealthTab';
import type { WithdrawalEntry } from '@/pages/health/healthUtils';

/** Vaccines, treatments and vet visits of a cow, with the milk / meat withdrawal warning. */
export function HealthTab({ cow }: { cow: CowDetail }) {
  const withdrawals: WithdrawalEntry[] = [];
  if (cow.withdrawalMilkUntil) withdrawals.push({ product: 'MILK', until: cow.withdrawalMilkUntil });
  if (cow.withdrawalMeatUntil) withdrawals.push({ product: 'MEAT', until: cow.withdrawalMeatUntil });
  return (
    <AnimalHealthTab
      animal={{ kind: 'cow', id: cow.id, label: cow.name ? `${cow.name} · ${cow.earTag}` : cow.earTag }}
      withdrawals={withdrawals}
    />
  );
}
