import { Milk } from 'lucide-react';
import { ComingSoon } from '@/components/shared/ComingSoon';
import { PageHeader } from '@/components/shared/PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';

/** Placeholder: replaced by the real page in a later phase. */
export default function MilkEntryPage() {
  usePageTitle('Regjistro qumështin');
  return (
    <>
      <PageHeader title="Regjistro qumështin" />
      <ComingSoon icon={Milk} title="Regjistro qumështin" />
    </>
  );
}
