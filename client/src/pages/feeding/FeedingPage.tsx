import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CalendarCheck, ChevronDown, Coins, Loader2, Plus, UserRoundX, Users, Wheat } from 'lucide-react';
import { toast } from 'sonner';
import { sq, todayIso } from '@kopeja/shared';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { useFeedingOverview } from '@/lib/queries';
import { AssignPlanDialog } from './AssignPlanDialog';
import { PlanCard, type OverviewPlan } from './PlanCard';
import { PlanEditorDialog } from './PlanEditorDialog';
import { TotalsTable } from './TotalsTable';
import { fmtPrice, useInvalidateFeeding } from './feedingUtils';

const t = sq.feeding;

function StatCard({ icon: Icon, label, children, tone = 'forest' }: { icon: typeof Users; label: string; children: React.ReactNode; tone?: 'forest' | 'earth' }) {
  return (
    <section className="flex flex-col gap-2 rounded-3xl border bg-card p-5 shadow-soft">
      <header className="flex items-center gap-2.5">
        <span className={`grid size-9 place-items-center rounded-xl ${tone === 'earth' ? 'bg-earth-100 text-earth-700' : 'bg-forest-50 text-forest-700'}`}>
          <Icon className="size-[1.15rem]" />
        </span>
        <h2 className="font-sans text-sm font-semibold text-muted-foreground">{label}</h2>
      </header>
      {children}
    </section>
  );
}

export default function FeedingPage() {
  usePageTitle(t.page.title);
  const overview = useFeedingOverview();
  const invalidate = useInvalidateFeeding();

  const [editor, setEditor] = useState<{ open: boolean; plan?: OverviewPlan }>({ open: false });
  const [assign, setAssign] = useState<{ open: boolean; plan?: OverviewPlan }>({ open: false });
  const [showArchived, setShowArchived] = useState(false);

  const markAll = useMutation({
    mutationFn: () => api.post<{ logged: number; alreadyLogged: number }>('/feeding/logs/as-planned', { date: todayIso(), all: true, cowIds: [], flockIds: [] }),
    onSuccess: (res) => {
      toast.success(t.summary.markAllFedResult(res.logged, res.alreadyLogged));
      invalidate();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const data = overview.data;
  const activePlans = (data?.plans ?? []).filter((p) => !p.archived);
  const archivedPlans = (data?.plans ?? []).filter((p) => p.archived);
  const fedPct = data && data.animalsOnPlan > 0 ? Math.min(100, Math.round((data.fedToday / data.animalsOnPlan) * 100)) : 0;
  const noPlanTotal = (data?.withoutPlan.cows ?? 0) + (data?.withoutPlan.flocks ?? 0);

  return (
    <>
      <PageHeader
        title={t.page.title}
        description={t.page.description}
        actions={
          <Button size="lg" className="w-full sm:w-auto" onClick={() => setEditor({ open: true })}>
            <Plus /> {t.page.newPlan}
          </Button>
        }
      />

      {overview.isPending ? (
        <div className="space-y-4" aria-busy="true">
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-32 rounded-3xl" />
            <Skeleton className="h-32 rounded-3xl" />
            <Skeleton className="h-32 rounded-3xl" />
          </div>
          <Skeleton className="h-24 rounded-3xl" />
          <Skeleton className="h-64 rounded-3xl" />
        </div>
      ) : overview.isError || !data ? (
        <ErrorState message={t.page.loadError} onRetry={() => void overview.refetch()} />
      ) : (
        <div className="space-y-8">
          {/* Summary */}
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={Users} label={t.summary.onPlan}>
              <p className="font-heading text-4xl font-semibold text-forest-900">{data.animalsOnPlan}</p>
              <p className="text-sm text-muted-foreground">{t.summary.onPlanHint}</p>
            </StatCard>

            <StatCard icon={UserRoundX} label={t.summary.withoutPlan} tone="earth">
              <p className="font-heading text-4xl font-semibold text-forest-900">{noPlanTotal}</p>
              <p className="text-sm text-muted-foreground">{t.summary.withoutPlanDetail(data.withoutPlan.cows, data.withoutPlan.flocks)}</p>
              {noPlanTotal > 0 && (
                <Button variant="outline" size="sm" className="mt-1 self-start" onClick={() => setAssign({ open: true })}>
                  {t.summary.assignPlan}
                </Button>
              )}
            </StatCard>

            <StatCard icon={Coins} label={t.summary.cost}>
              {data.dailyCost !== null && data.monthlyCost !== null ? (
                <>
                  <p className="font-heading text-3xl font-semibold text-forest-900">
                    {fmtPrice(data.dailyCost)} <span className="font-sans text-sm font-medium text-muted-foreground">{t.summary.costDaily}</span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    <strong className="text-foreground">{fmtPrice(data.monthlyCost)}</strong> {t.summary.costMonthly}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t.summary.pricesMissing}{' '}
                  <Link to="/cilesimet" className="font-semibold text-forest-700 underline underline-offset-2">
                    {t.summary.pricesMissingLink}
                  </Link>
                </p>
              )}
            </StatCard>
          </div>

          {/* Fed today */}
          <section className="flex flex-col gap-4 rounded-3xl border bg-forest-900 p-5 text-cream-100 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="min-w-0 flex-1">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-cream-200/80">
                <CalendarCheck className="size-4" /> {t.summary.fedToday}
              </h2>
              <p className="mt-1 font-heading text-3xl font-semibold">{t.summary.fedTodayOf(data.fedToday, data.animalsOnPlan)}</p>
              <div className="mt-3 h-2.5 max-w-sm overflow-hidden rounded-full bg-forest-700" role="progressbar" aria-valuenow={fedPct} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-cream-100 transition-all" style={{ width: `${fedPct}%` }} />
              </div>
            </div>
            <Button
              size="lg"
              variant="secondary"
              className="w-full sm:w-auto"
              disabled={markAll.isPending || data.animalsOnPlan === 0}
              onClick={() => markAll.mutate()}
            >
              {markAll.isPending ? <Loader2 className="animate-spin" /> : <CalendarCheck />}
              {markAll.isPending ? t.summary.markAllFedBusy : t.summary.markAllFed}
            </Button>
          </section>

          {/* Farm needs */}
          <section>
            <h2 className="mb-1 font-heading text-2xl font-semibold text-forest-900">{t.totals.title}</h2>
            <p className="mb-4 text-sm text-muted-foreground">{t.totals.explain}</p>
            <TotalsTable overview={data} />
          </section>

          {/* Plans */}
          <section>
            <h2 className="mb-4 font-heading text-2xl font-semibold text-forest-900">{t.plans.title}</h2>
            {data.plans.length === 0 ? (
              <EmptyState
                icon={Wheat}
                title={t.plans.empty.title}
                description={t.plans.empty.text}
                action={
                  <Button size="lg" onClick={() => setEditor({ open: true })}>
                    <Plus /> {t.plans.empty.action}
                  </Button>
                }
              />
            ) : (
              <div className="space-y-6">
                <div className="grid gap-4 lg:grid-cols-2">
                  {activePlans.map((p) => (
                    <PlanCard key={p.id} plan={p} onEdit={(plan) => setEditor({ open: true, plan })} onAssign={(plan) => setAssign({ open: true, plan })} />
                  ))}
                </div>

                {archivedPlans.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowArchived((s) => !s)}
                      aria-expanded={showArchived}
                      className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <ChevronDown className={`size-4 transition-transform ${showArchived ? 'rotate-180' : ''}`} />
                      {t.plans.archivedTitle(archivedPlans.length)}
                    </button>
                    {showArchived && (
                      <div className="mt-3 grid gap-4 lg:grid-cols-2">
                        {archivedPlans.map((p) => (
                          <PlanCard key={p.id} plan={p} onEdit={(plan) => setEditor({ open: true, plan })} onAssign={(plan) => setAssign({ open: true, plan })} />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      <PlanEditorDialog open={editor.open} onOpenChange={(o) => setEditor((s) => ({ ...s, open: o }))} plan={editor.plan} />
      <AssignPlanDialog open={assign.open} onOpenChange={(o) => setAssign((s) => ({ ...s, open: o }))} plan={assign.plan} />
    </>
  );
}
