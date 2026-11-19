import { Milk } from 'lucide-react';
import type { CowDetail } from '@kopeja/shared';
import { ComingSoon } from '@/components/shared/ComingSoon';

/** Placeholder: replaced by the real tab in a later phase. */
export function MilkTab({ cow: _cow }: { cow: CowDetail }) {
  return <ComingSoon icon={Milk} title="Qumështi" description="Prodhimi i qumështit." />;
}
