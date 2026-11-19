import { Egg } from 'lucide-react';
import { ComingSoon } from '@/components/shared/ComingSoon';
import { PageHeader } from '@/components/shared/PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';

/** Placeholder: replaced by the real page in a later phase. */
export default function EggsPage() {
  usePageTitle('Vezët');
  return (
    <>
      <PageHeader title="Vezët" />
      <ComingSoon icon={Egg} title="Vezët" />
    </>
  );
}
