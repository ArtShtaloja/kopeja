import { FileText } from 'lucide-react';
import type { CowDetail } from '@kopeja/shared';
import { ComingSoon } from '@/components/shared/ComingSoon';

/** Placeholder: replaced by the real tab in a later phase. */
export function DocumentsTab({ cow: _cow }: { cow: CowDetail }) {
  return <ComingSoon icon={FileText} title="Dokumentet" description="Dokumentet dhe skedarët." />;
}
