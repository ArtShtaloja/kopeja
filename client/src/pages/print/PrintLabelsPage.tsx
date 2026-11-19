import { QrCode } from 'lucide-react';
import { ComingSoon } from '@/components/shared/ComingSoon';
import { PageHeader } from '@/components/shared/PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';

/** Placeholder: replaced by the real page in a later phase. */
export default function PrintLabelsPage() {
  usePageTitle('Printo etiketat');
  return (
    <>
      <PageHeader title="Printo etiketat" />
      <ComingSoon icon={QrCode} title="Printo etiketat" />
    </>
  );
}
