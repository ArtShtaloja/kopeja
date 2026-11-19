import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, Bird, ChevronLeft, MapPin, Pencil, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { FLOCK_PURPOSE_LABELS, formatNumber, sq, type FlockDTO } from '@kopeja/shared';
import { FlockStatusBadge } from '@/components/shared/badges';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorState } from '@/components/shared/ErrorState';
import { PageHeader } from '@/components/shared/PageHeader';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { ReportButtons } from '@/components/shared/QrCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api, ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { flockPhotoUrl, keys, useFlock } from '@/lib/queries';
import { FlockInfoTab } from './FlockInfoTab';
import { MortalityTab } from './MortalityTab';
import { PILL_TABS_LIST, PILL_TABS_TRIGGER, alivePercent } from './flockUtils';
import { DocumentsTab } from './tabs/DocumentsTab';
import { EggsTab } from './tabs/EggsTab';
import { FeedingTab } from './tabs/FeedingTab';
import { HealthTab } from './tabs/HealthTab';
import { HistoryTab } from './tabs/HistoryTab';
import { WithdrawalBanner } from '@/pages/health/WithdrawalBanner';

const TAB_KEYS = ['te-dhenat', 'shendeti', 'ushqimi', 'vezet', 'dokumentet', 'historia'] as const;
const TABS = TAB_KEYS.map((value) => ({ value, label: sq.flocks.profile.tabs[value] }));

function BackLink() {
  return (
    <Link
      to="/pulat"
      className="-my-1 mb-2 inline-flex min-h-11 items-center gap-1 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      <ChevronLeft className="size-4" />
      {sq.flocks.profile.back}
    </Link>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label={sq.flocks.profile.loading}>
      <Skeleton className="h-48 w-full rounded-3xl" />
      <Skeleton className="h-12 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-3xl" />
    </div>
  );
}

function Header({ flock }: { flock: FlockDTO }) {
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const archived = flock.status === 'ARCHIVED';
  const alive = alivePercent(flock);

  const toggle = useMutation({
    mutationFn: () => api.post<FlockDTO>(`/flocks/${flock.id}/${archived ? 'restore' : 'archive'}`),
    onSuccess: (updated) => {
      qc.setQueryData(keys.flock(flock.id), updated);
      void qc.invalidateQueries({ queryKey: keys.flocks });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      toast.success(archived ? sq.flocks.profile.toasts.restored : sq.flocks.profile.toasts.archived);
      setConfirming(false);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <section className="rounded-3xl border bg-card p-4 shadow-soft sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <PhotoThumb
          src={flock.hasPhoto ? `${flockPhotoUrl(flock.id)}?v=${encodeURIComponent(flock.updatedAt)}` : null}
          alt={sq.flocks.profile.photoAlt(flock.name)}
          Fallback={Bird}
          className="aspect-[4/3] w-full rounded-2xl sm:size-36 sm:w-36"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-semibold text-forest-900 sm:text-3xl">{flock.name}</h1>
            <FlockStatusBadge status={flock.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {[flock.breed, FLOCK_PURPOSE_LABELS[flock.purpose]].filter(Boolean).join(' · ')}
          </p>
          {flock.locationName && (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4" /> {flock.locationName}
            </p>
          )}

          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-4xl leading-none font-semibold text-forest-800">
                {formatNumber(flock.currentCount)}
              </span>
              <span className="text-sm text-muted-foreground">
                {sq.flocks.profile.countCaption(flock.currentCount, formatNumber(flock.startingCount))}
              </span>
            </div>
            {flock.currentCount === 0 && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-900">
                <TriangleAlert className="size-4 shrink-0" />
                {sq.flocks.profile.noBirds}
              </p>
            )}
            <WithdrawalBanner
              compact
              className="mt-3 max-w-md"
              items={[
                ...(flock.withdrawalEggsUntil ? [{ product: 'EGGS' as const, until: flock.withdrawalEggsUntil }] : []),
                ...(flock.withdrawalMeatUntil ? [{ product: 'MEAT' as const, until: flock.withdrawalMeatUntil }] : []),
              ]}
            />
            <div
              className="mt-2.5 h-2 max-w-sm overflow-hidden rounded-full bg-forest-100"
              role="img"
              aria-label={sq.flocks.profile.aliveAria(Math.round(alive))}
            >
              <div className="h-full rounded-full bg-forest-600" style={{ width: `${alive}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2 border-t border-border/70 pt-4">
        <Button asChild variant="outline" size="lg">
          <Link to={`/pulat/${flock.id}/ndrysho`}>
            <Pencil /> {sq.flocks.profile.edit}
          </Link>
        </Button>
        <Button variant="outline" size="lg" onClick={() => setConfirming(true)}>
          {archived ? <ArchiveRestore /> : <Archive />}
          {archived ? sq.flocks.profile.restore : sq.flocks.profile.archive}
        </Button>
        <ReportButtons kind="flock" id={flock.id} className="w-full sm:ml-auto sm:w-56" />
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        destructive={false}
        title={archived ? sq.flocks.profile.confirm.restoreTitle : sq.flocks.profile.confirm.archiveTitle}
        description={
          archived
            ? sq.flocks.profile.confirm.restoreDescription(flock.name)
            : sq.flocks.profile.confirm.archiveDescription(flock.name)
        }
        confirmLabel={archived ? sq.flocks.profile.restore : sq.flocks.profile.archive}
        loading={toggle.isPending}
        onConfirm={() => toggle.mutate()}
      />
    </section>
  );
}

export default function FlockProfilePage() {
  const params = useParams();
  const id = Number(params.id);
  const [sp, setSp] = useSearchParams();
  const query = useFlock(id);
  usePageTitle(query.data?.name ?? sq.flocks.profile.titleFallback);

  const requested = sp.get('tab');
  const tab = TABS.some((t) => t.value === requested) ? (requested as string) : 'te-dhenat';

  if (query.isPending) {
    return (
      <>
        <BackLink />
        <ProfileSkeleton />
      </>
    );
  }

  if (query.isError) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    return (
      <>
        <PageHeader title={sq.flocks.profile.titleFallback} back={{ to: '/pulat', label: sq.flocks.profile.back }} />
        <ErrorState
          message={notFound ? sq.flocks.profile.notFound : sq.flocks.profile.loadError}
          onRetry={notFound ? undefined : () => void query.refetch()}
        />
      </>
    );
  }

  const flock = query.data;
  return (
    <>
      <BackLink />
      <div className="space-y-5">
        <Header flock={flock} />

        <Tabs
          value={tab}
          onValueChange={(v) => {
            const next = new URLSearchParams(sp);
            if (v === 'te-dhenat') next.delete('tab');
            else next.set('tab', v);
            setSp(next, { replace: true });
          }}
          className="gap-5"
        >
          <TabsList className={PILL_TABS_LIST} aria-label={sq.flocks.profile.tabsAria}>
            {TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value} className={PILL_TABS_TRIGGER}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="te-dhenat">
            <div className="space-y-6">
              <FlockInfoTab flock={flock} />
              {/* The mortality log lives here: adding or deleting an entry updates the live count */}
              <MortalityTab flock={flock} />
            </div>
          </TabsContent>
          <TabsContent value="shendeti">
            <HealthTab flock={flock} />
          </TabsContent>
          <TabsContent value="ushqimi">
            <FeedingTab flock={flock} />
          </TabsContent>
          <TabsContent value="vezet">
            <EggsTab flock={flock} />
          </TabsContent>
          <TabsContent value="dokumentet">
            <DocumentsTab flock={flock} />
          </TabsContent>
          <TabsContent value="historia">
            <HistoryTab flock={flock} />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
