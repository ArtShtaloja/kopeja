import { Wheat } from 'lucide-react';
import type { FlockDTO } from '@kopeja/shared';
import { ComingSoon } from '@/components/shared/ComingSoon';

/** Placeholder: replaced by the real tab in a later phase. */
export function FeedingTab({ flock: _flock }: { flock: FlockDTO }) {
  return <ComingSoon icon={Wheat} title="Ushqimi" description="Plani i ushqimit për këtë tufë." />;
}
