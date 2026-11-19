import { Scale } from 'lucide-react';
import type { CowDetail } from '@kopeja/shared';
import { ComingSoon } from '@/components/shared/ComingSoon';

/** Placeholder: replaced by the real tab in a later phase. */
export function WeightTab({ cow: _cow }: { cow: CowDetail }) {
  return <ComingSoon icon={Scale} title="Pesha" description="Peshimet në kg." />;
}
