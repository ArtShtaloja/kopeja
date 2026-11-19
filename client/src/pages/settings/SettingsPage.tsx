import { PageHeader } from '@/components/shared/PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';
import { BackupCard } from './BackupCard';
import { BreedsCard } from './BreedsCard';
import { ExportCard } from './ExportCard';
import { FarmProfileCard } from './FarmProfileCard';
import { FeedTypesCard } from './FeedTypesCard';
import { LocationsCard } from './LocationsCard';
import { PasswordCard } from './PasswordCard';
import { VaccineTemplatesCard } from './VaccineTemplatesCard';

export default function SettingsPage() {
  usePageTitle('Cilësimet');
  return (
    <>
      <PageHeader title="Cilësimet" description="Të dhënat e fermës, fjalëkalimi dhe listat që përdorni gjatë punës." />
      <div className="max-w-3xl space-y-5">
        <FarmProfileCard />
        <LocationsCard />
        <BreedsCard />
        <VaccineTemplatesCard />
        <FeedTypesCard />
        <PasswordCard />
        <ExportCard />
        <BackupCard />
      </div>
    </>
  );
}
