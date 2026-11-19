import { useState } from 'react';
import { farmParts, formatDate, sq, todayIso, type ReminderDTO } from '@kopeja/shared';
import { ErrorState } from '@/components/shared/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useAuth } from '@/lib/auth';
import { useDashboard } from '@/lib/queries';
import { HealthRecordDialog } from '@/pages/health/HealthRecordDialog';
import { ChickensCard } from './ChickensCard';
import { CowsCard } from './CowsCard';
import { QuickActions } from './QuickActions';
import { RecentAnimals } from './RecentAnimals';
import { TodayNumbers } from './TodayNumbers';
import { TodaySection } from './TodaySection';
import { EggsTrendChart, MilkTrendChart } from './TrendCharts';

const t = sq.dashboard;

function greeting(hour: number): string {
  if (hour < 12) return t.greeting.morning;
  if (hour < 18) return t.greeting.afternoon;
  return t.greeting.evening;
}

function TotalsSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-3" aria-busy="true" aria-label={t.loading}>
      <Skeleton className="h-72 rounded-3xl lg:col-span-2" />
      <Skeleton className="h-72 rounded-3xl" />
    </div>
  );
}

interface VaccineDialogState {
  /** Changes every time the dialog is opened, so the form starts fresh. */
  id: number;
  animal?: { kind: 'cow' | 'flock'; id: number; label: string };
  vaccineName?: string;
}

export default function DashboardPage() {
  usePageTitle(t.title);
  const { user } = useAuth();
  const totals = useDashboard();
  const [vaccine, setVaccine] = useState<VaccineDialogState | null>(null);

  // Greeting and date use the farm's time zone (Europe/Belgrade), not the phone's.
  const now = new Date();
  const parts = farmParts(now);
  const firstName = user?.ownerName?.trim().split(/\s+/)[0];

  const openVaccine = (r?: ReminderDTO) =>
    setVaccine({
      id: Date.now(),
      animal: r ? { kind: r.animal.kind, id: r.animal.id, label: r.animal.label } : undefined,
      vaccineName: r && typeof r.data.vaccineName === 'string' ? r.data.vaccineName : undefined,
    });

  return (
    <>
      <header className="mb-6 md:mb-8">
        <h1 className="font-heading text-3xl font-semibold text-forest-900 md:text-4xl">
          {greeting(parts.hour)}
          {firstName ? `, ${firstName}` : ''}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground md:text-base">
          {user?.farmName ? `${user.farmName} – ` : ''}
          {t.weekdays[parts.weekday]?.toLowerCase()}, {formatDate(todayIso(now))}
        </p>
      </header>

      <div className="space-y-5 md:space-y-6">
        {/* Everything that needs attention today */}
        <TodaySection onRegisterVaccine={(r) => openVaccine(r)} />

        <QuickActions onRegisterVaccine={() => openVaccine()} />
        <TodayNumbers />

        {totals.isPending ? (
          <TotalsSkeleton />
        ) : totals.isError ? (
          <ErrorState message={t.loadFailed} onRetry={() => void totals.refetch()} />
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            <CowsCard data={totals.data} className="lg:col-span-2" />
            <ChickensCard data={totals.data} />
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <MilkTrendChart />
          <EggsTrendChart />
        </div>

        {totals.data && <RecentAnimals items={totals.data.recentAnimals} />}
      </div>

      {vaccine && (
        <HealthRecordDialog
          key={vaccine.id}
          open
          onOpenChange={(o) => !o && setVaccine(null)}
          kind="VACCINATION"
          animal={vaccine.animal}
          prefill={vaccine.vaccineName ? { vaccineName: vaccine.vaccineName } : undefined}
        />
      )}
    </>
  );
}
