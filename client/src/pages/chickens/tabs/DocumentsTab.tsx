import type { FlockDTO } from '@kopeja/shared';
import { DocumentsPanel } from '@/components/documents/DocumentsPanel';

export function DocumentsTab({ flock }: { flock: FlockDTO }) {
  return <DocumentsPanel kind="flock" id={flock.id} active={flock.status === 'ACTIVE'} />;
}
