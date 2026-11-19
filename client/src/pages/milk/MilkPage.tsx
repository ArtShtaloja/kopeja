import { Milk } from 'lucide-react';
import { ComingSoon } from '@/components/shared/ComingSoon';
import { PageHeader } from '@/components/shared/PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';

/** Placeholder: replaced by the real page in a later phase. */
export default function MilkPage() {
  usePageTitle('Qumështi');
  return (
    <>
      <PageHeader title="Qumështi" />
      <ComingSoon icon={Milk} title="Qumështi" />
    </>
  );
}
