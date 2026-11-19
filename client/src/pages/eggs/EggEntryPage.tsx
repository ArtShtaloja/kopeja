import { Egg } from 'lucide-react';
import { ComingSoon } from '@/components/shared/ComingSoon';
import { PageHeader } from '@/components/shared/PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';

/** Placeholder: replaced by the real page in a later phase. */
export default function EggEntryPage() {
  usePageTitle('Regjistro vezët');
  return (
    <>
      <PageHeader title="Regjistro vezët" />
      <ComingSoon icon={Egg} title="Regjistro vezët" />
    </>
  );
}
