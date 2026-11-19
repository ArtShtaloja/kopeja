import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, MapPin, Pencil, Repeat } from 'lucide-react';
import { sq, CATEGORY_LABELS, SEX_LABELS, formatAge } from '@kopeja/shared';
import { CategoryBadge, StatusBadge } from '@/components/shared/badges';
import { CowBadges } from '@/components/shared/CowBadges';
import { ErrorState } from '@/components/shared/ErrorState';
import { PageHeader } from '@/components/shared/PageHeader';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { ReportButtons } from '@/components/shared/QrCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePageTitle } from '@/hooks/usePageTitle';
import { ApiError } from '@/lib/api';
import { cowPhotoUrl, useCow } from '@/lib/queries';
import { CowDataTab } from './CowDataTab';
import { CowHistoryTab } from './CowHistoryTab';
import { StatusDialog } from './StatusDialog';
import { BreedingTab } from './tabs/BreedingTab';
import { DocumentsTab } from './tabs/DocumentsTab';
import { FeedingTab } from './tabs/FeedingTab';
import { HealthTab } from './tabs/HealthTab';
import { MilkTab } from './tabs/MilkTab';
import { WeightTab } from './tabs/WeightTab';

const TAB_KEYS = ['te-dhenat', 'shendeti', 'ushqimi', 'qumeshti', 'riprodhimi', 'pesha', 'dokumentet', 'historia'] as const;
const TAB_DEFS = TAB_KEYS.map((value) => ({ value, label: sq.cows.profile.tabs[value] }));

const TABS: string[] = TAB_DEFS.map((t) => t.value);

const tabTrigger =
  'min-h-10 flex-none rounded-xl px-4 text-sm font-semibold whitespace-nowrap data-active:bg-card data-active:text-forest-800 data-active:shadow-soft';

export default function CowProfilePage() {
  const { id } = useParams();
  const cowId = Number(id);
  const query = useCow(Number.isInteger(cowId) && cowId > 0 ? cowId : null);
  const [sp, setSp] = useSearchParams();
  const [statusOpen, setStatusOpen] = useState(false);

  const cow = query.data;
  usePageTitle(cow ? (cow.name ?? cow.earTag) : sq.cows.profile.titleFallback);

  const tabParam = sp.get('tab') ?? 'te-dhenat';
  const tab = TABS.includes(tabParam) ? tabParam : 'te-dhenat';

  if (query.isPending) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-44 rounded-3xl" />
        <Skeleton className="h-12 rounded-2xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    );
  }
  if (query.isError || !cow) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    return (
      <>
        <PageHeader title={sq.cows.profile.titleFallback} back={{ to: '/lopet', label: sq.cows.profile.backToList }} />
        <ErrorState
          message={notFound ? sq.cows.profile.notFound : sq.cows.profile.loadError}
          onRetry={notFound ? undefined : () => query.refetch()}
        />
      </>
    );
  }

  const mainPhoto = cow.photos[0];
  const title = cow.name || cow.earTag;

  return (
    <>
      <Link
        to={cow.status === 'ACTIVE' ? '/lopet' : '/lopet?status=ARCHIVE'}
        className="-my-1 mb-2 inline-flex min-h-11 items-center gap-1 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        {sq.cows.profile.backToList}
      </Link>

      {/* Header card */}
      <section className="mb-6 rounded-3xl border bg-card p-4 shadow-soft sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
         <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center sm:gap-5">
          <PhotoThumb
            src={mainPhoto ? cowPhotoUrl(mainPhoto.id) : null}
            alt={title}
            className="size-24 shrink-0 rounded-3xl sm:size-36"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={cow.status} />
              <CategoryBadge category={cow.category} />
            </div>
            <CowBadges data={cow} className="mt-2" />
            <h1 className="mt-2 font-heading text-2xl font-semibold text-forest-900 sm:text-4xl">{title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span
                className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                  cow.earTagIsTemporary ? 'bg-stone-100 text-stone-600 italic' : 'bg-amber-100 text-amber-900'
                }`}
              >
                {cow.earTag}
              </span>
              <span>{CATEGORY_LABELS[cow.category]} · {SEX_LABELS[cow.sex]}</span>
              <span>{formatAge(cow.dateOfBirth)}</span>
              {cow.locationName && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" />
                  {cow.locationName}
                </span>
              )}
            </p>
          </div>
         </div>
          <div className="flex flex-col gap-2 sm:w-56">
            <div className="flex gap-2 sm:flex-col">
              <Button asChild className="flex-1">
                <Link to={`/lopet/${cow.id}/ndrysho`}>
                  <Pencil /> {sq.cows.profile.edit}
                </Link>
              </Button>
              <Button variant="outline" className="flex-1" onClick={() => setStatusOpen(true)}>
                <Repeat /> {sq.cows.profile.changeStatus}
              </Button>
            </div>
            <ReportButtons kind="cow" id={cow.id} />
          </div>
        </div>
      </section>

      <Tabs value={tab} onValueChange={(v) => setSp(v === 'te-dhenat' ? {} : { tab: v }, { replace: true })}>
        <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <TabsList className="h-auto w-max min-w-full justify-start gap-1 rounded-2xl bg-muted p-1 group-data-horizontal/tabs:h-auto sm:min-w-0">
            {TAB_DEFS.map((t) => (
              <TabsTrigger key={t.value} value={t.value} className={tabTrigger}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="te-dhenat" className="mt-4">
          <CowDataTab cow={cow} />
        </TabsContent>
        <TabsContent value="shendeti" className="mt-4">
          <HealthTab cow={cow} />
        </TabsContent>
        <TabsContent value="ushqimi" className="mt-4">
          <FeedingTab cow={cow} />
        </TabsContent>
        <TabsContent value="qumeshti" className="mt-4">
          <MilkTab cow={cow} />
        </TabsContent>
        <TabsContent value="riprodhimi" className="mt-4">
          <BreedingTab cow={cow} />
        </TabsContent>
        <TabsContent value="pesha" className="mt-4">
          <WeightTab cow={cow} />
        </TabsContent>
        <TabsContent value="dokumentet" className="mt-4">
          <DocumentsTab cow={cow} />
        </TabsContent>
        <TabsContent value="historia" className="mt-4">
          <CowHistoryTab cowId={cow.id} />
        </TabsContent>
      </Tabs>

      <StatusDialog cow={cow} open={statusOpen} onOpenChange={setStatusOpen} />
    </>
  );
}
