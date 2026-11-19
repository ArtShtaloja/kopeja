import { FileText } from 'lucide-react';
import type { FlockDTO } from '@kopeja/shared';
import { ComingSoon } from '@/components/shared/ComingSoon';

/** Placeholder: replaced by the real tab in a later phase. */
export function DocumentsTab({ flock: _flock }: { flock: FlockDTO }) {
  return <ComingSoon icon={FileText} title="Dokumentet" description="Dokumentet dhe skedarët." />;
}
