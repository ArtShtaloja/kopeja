import { Wheat } from 'lucide-react';
import { ComingSoon } from '@/components/shared/ComingSoon';
import { PageHeader } from '@/components/shared/PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function FeedingPage() {
  usePageTitle('Ushqimi');
  return (
    <>
      <PageHeader title="Ushqimi" description="Planet e ushqimit dhe shpenzimet për ushqim." />
      <ComingSoon
        icon={Wheat}
        title="Ushqimi"
        description="Këtu do të krijoni planet e ushqimit për lopët dhe pulat dhe do të ndiqni sasitë dhe shpenzimet."
      />
    </>
  );
}
