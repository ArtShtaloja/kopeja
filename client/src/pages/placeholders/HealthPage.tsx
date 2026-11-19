import { HeartPulse } from 'lucide-react';
import { ComingSoon } from '@/components/shared/ComingSoon';
import { PageHeader } from '@/components/shared/PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function HealthPage() {
  usePageTitle('Shëndeti');
  return (
    <>
      <PageHeader title="Shëndeti" description="Vaksinat, trajtimet dhe dokumentet shëndetësore." />
      <ComingSoon
        icon={HeartPulse}
        title="Shëndeti"
        description="Këtu do të regjistroni vaksinat, trajtimet dhe vizitat te veterineri, me kujtesa automatike."
      />
    </>
  );
}
