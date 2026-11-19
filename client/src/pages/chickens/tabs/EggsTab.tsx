import { Egg } from 'lucide-react';
import type { FlockDTO } from '@kopeja/shared';
import { ComingSoon } from '@/components/shared/ComingSoon';

/** Placeholder: replaced by the real tab in a later phase. */
export function EggsTab({ flock: _flock }: { flock: FlockDTO }) {
  return <ComingSoon icon={Egg} title="Vezët" description="Prodhimi i vezëve." />;
}
