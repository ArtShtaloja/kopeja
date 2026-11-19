import { PageHeader } from '@/components/shared/PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';
import { BreedsCard } from './BreedsCard';
import { FarmProfileCard } from './FarmProfileCard';
import { LocationsCard } from './LocationsCard';
import { PasswordCard } from './PasswordCard';

export default function SettingsPage() {
  usePageTitle('Cilësimet');
  return (
    <>
      <PageHeader title="Cilësimet" description="Të dhënat e fermës, fjalëkalimi dhe listat që përdorni gjatë punës." />
      <div className="max-w-3xl space-y-5">
        <FarmProfileCard />
        <LocationsCard />
        <BreedsCard />
        <PasswordCard />
      </div>
    </>
  );
}
