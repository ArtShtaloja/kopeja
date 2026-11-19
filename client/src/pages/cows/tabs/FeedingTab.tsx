import { Wheat } from 'lucide-react';
import type { CowDetail } from '@kopeja/shared';
import { ComingSoon } from '@/components/shared/ComingSoon';

/** Placeholder: replaced by the real tab in a later phase. */
export function FeedingTab({ cow: _cow }: { cow: CowDetail }) {
  return <ComingSoon icon={Wheat} title="Ushqimi" description="Plani i ushqimit për këtë lopë." />;
}
