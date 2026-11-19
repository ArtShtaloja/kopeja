import type { CowDetail } from '@kopeja/shared';
import { DocumentsPanel } from '@/components/documents/DocumentsPanel';

export function DocumentsTab({ cow }: { cow: CowDetail }) {
  return <DocumentsPanel kind="cow" id={cow.id} active={cow.status === 'ACTIVE'} />;
}
