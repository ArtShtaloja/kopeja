import { Link } from 'react-router-dom';
import { Bird, Plus } from 'lucide-react';
import { formatNumber, type DashboardDTO } from '@kopeja/shared';
import { Button } from '@/components/ui/button';

export function ChickensCard({ data, className = '' }: { data: DashboardDTO; className?: string }) {
  const { totalChickens, flockCount } = data;
  return (
    <section className={`flex flex-col rounded-3xl border bg-card p-5 shadow-soft sm:p-6 ${className}`}>
      <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <span className="grid size-8 place-items-center rounded-xl bg-earth-100 text-earth-600">
          <Bird className="size-4.5" />
        </span>
        Pula
      </p>

      {flockCount === 0 ? (
        <div className="mt-4 flex flex-1 flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">Ende nuk keni asnjë tufë aktive. Shtoni tufën e parë për të ndjekur pulat.</p>
          <Button asChild size="lg" variant="outline">
            <Link to="/pulat/e-re">
              <Plus /> Shto tufë
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <p className="mt-3 font-heading text-5xl leading-none font-semibold text-forest-900">{formatNumber(totalChickens)}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {totalChickens === 1 ? 'pulë' : 'pula'} në {flockCount} {flockCount === 1 ? 'tufë aktive' : 'tufa aktive'}
          </p>
          <Link
            to="/pulat"
            className="mt-auto inline-flex min-h-10 items-center pt-4 text-sm font-semibold text-forest-700 underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Shiko tufat
          </Link>
        </>
      )}
    </section>
  );
}
