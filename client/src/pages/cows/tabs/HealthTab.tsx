import { HeartPulse } from 'lucide-react';
import type { CowDetail } from '@kopeja/shared';
import { ComingSoon } from '@/components/shared/ComingSoon';

/** Placeholder: replaced by the real tab in a later phase. */
export function HealthTab({ cow: _cow }: { cow: CowDetail }) {
  return <ComingSoon icon={HeartPulse} title="Shëndeti" description="Vaksinat, trajtimet dhe vizitat te veterineri." />;
}
