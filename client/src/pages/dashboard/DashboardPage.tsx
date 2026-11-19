import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { farmParts, formatDate, todayIso } from '@kopeja/shared';
import { ErrorState } from '@/components/shared/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useAuth } from '@/lib/auth';
import { useDashboard } from '@/lib/queries';
import { ChickensCard } from './ChickensCard';
import { CowsCard } from './CowsCard';
import { RecentAnimals } from './RecentAnimals';
import { RemindersCard } from './RemindersCard';

const WEEKDAYS = ['E diel', 'E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë'];

function greeting(hour: number): string {
  if (hour < 12) return 'Mirëmëngjes';
  if (hour < 18) return 'Mirëdita';
  return 'Mirëmbrëma';
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-3" aria-busy="true" aria-label="Duke ngarkuar">
      <Skeleton className="h-72 rounded-3xl lg:col-span-2" />
      <Skeleton className="h-72 rounded-3xl" />
      <Skeleton className="h-64 rounded-3xl lg:col-span-2" />
      <Skeleton className="h-64 rounded-3xl" />
    </div>
  );
}

export default function DashboardPage() {
  usePageTitle('Paneli');
  const { user } = useAuth();
  const query = useDashboard();

  // Greeting and date use the farm's time zone (Europe/Belgrade), not the phone's.
  const now = new Date();
  const parts = farmParts(now);
  const firstName = user?.ownerName?.trim().split(/\s+/)[0];

  return (
    <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
        <div className="min-w-0">
          <h1 className="font-heading text-3xl font-semibold text-forest-900 md:text-4xl">
            {greeting(parts.hour)}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground md:text-base">
            {user?.farmName ? `${user.farmName} – ` : ''}
            {WEEKDAYS[parts.weekday]?.toLowerCase()}, {formatDate(todayIso(now))}
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button asChild size="lg" className="flex-1 sm:flex-none">
            <Link to="/lopet/e-re">
              <Plus /> Shto lopë
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="flex-1 sm:flex-none">
            <Link to="/pulat/e-re">
              <Plus /> Shto tufë
            </Link>
          </Button>
        </div>
      </header>

      {query.isPending ? (
        <DashboardSkeleton />
      ) : query.isError ? (
        <ErrorState message="Paneli nuk u ngarkua. Kontrolloni lidhjen dhe provoni përsëri." onRetry={() => void query.refetch()} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <CowsCard data={query.data} className="lg:col-span-2" />
          <ChickensCard data={query.data} />
          <RemindersCard className="lg:col-start-3 lg:row-start-2" />
          <RecentAnimals items={query.data.recentAnimals} className="lg:col-span-2 lg:col-start-1 lg:row-start-2" />
        </div>
      )}
    </>
  );
}
