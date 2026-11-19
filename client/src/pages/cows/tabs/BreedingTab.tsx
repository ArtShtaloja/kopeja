import { Baby } from 'lucide-react';
import type { CowDetail } from '@kopeja/shared';
import { ComingSoon } from '@/components/shared/ComingSoon';

/** Placeholder: replaced by the real tab in a later phase. */
export function BreedingTab({ cow: _cow }: { cow: CowDetail }) {
  return <ComingSoon icon={Baby} title="Riprodhimi" description="Ngrohja, inseminimi dhe pjelljet." />;
}
