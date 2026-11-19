import { HeartPulse } from 'lucide-react';
import { ComingSoon } from '@/components/shared/ComingSoon';
import { PageHeader } from '@/components/shared/PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';

/** Placeholder: replaced by the real page in a later phase. */
export default function HealthPage() {
  usePageTitle('Shëndeti');
  return (
    <>
      <PageHeader title="Shëndeti" />
      <ComingSoon icon={HeartPulse} title="Shëndeti" />
    </>
  );
}
