import { HeartPulse } from 'lucide-react';
import type { FlockDTO } from '@kopeja/shared';
import { ComingSoon } from '@/components/shared/ComingSoon';

/** Placeholder: replaced by the real tab in a later phase. */
export function HealthTab({ flock: _flock }: { flock: FlockDTO }) {
  return <ComingSoon icon={HeartPulse} title="Shëndeti" description="Vaksinat dhe trajtimet e tufës." />;
}
