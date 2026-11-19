import { Link } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { Plus } from 'lucide-react';
import { CATEGORY_LABELS_PLURAL, COW_CATEGORIES, formatNumber, type CowCategory, type DashboardDTO } from '@kopeja/shared';
import { CowIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';

/** Slice colours chosen to stay distinct on the deep-green card. */
export const CATEGORY_COLORS: Record<CowCategory, string> = {
  COW: 'oklch(0.96 0.02 90)',
  HEIFER: 'oklch(0.78 0.08 68)',
  CALF: 'oklch(0.84 0.14 88)',
  BULL: 'oklch(0.72 0.09 175)',
};

/** The dashboard's one bold element: active cows, split by category. */
export function CowsCard({ data, className = '' }: { data: DashboardDTO; className?: string }) {
  const total = data.totalActiveCows;
  const slices = COW_CATEGORIES.map((c) => ({ key: c, value: data.cowsByCategory[c] })).filter((s) => s.value > 0);
  const summary = COW_CATEGORIES.map((c) => `${CATEGORY_LABELS_PLURAL[c]} ${data.cowsByCategory[c]}`).join(', ');

  return (
    <section className={`overflow-hidden rounded-3xl bg-forest-800 p-5 text-cream-100 shadow-lift sm:p-7 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-cream-100/80">
            <CowIcon className="size-5" /> Lopë aktive
          </p>
          <p className="mt-2 font-heading text-6xl leading-none font-semibold sm:text-7xl">{formatNumber(total)}</p>
          <Link
            to="/lopet"
            className="mt-4 inline-flex min-h-10 items-center rounded-lg text-sm font-semibold text-earth-200 underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-cream-100/40 focus-visible:outline-none"
          >
            Shiko të gjitha lopët
          </Link>
        </div>

        {total > 0 && (
          <div className="size-32 shrink-0 sm:size-40" role="img" aria-label={`Lopët sipas kategorisë: ${summary}`}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="key"
                  innerRadius="58%"
                  outerRadius="100%"
                  paddingAngle={slices.length > 1 ? 3 : 0}
                  cornerRadius={5}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                >
                  {slices.map((s) => (
                    <Cell key={s.key} fill={CATEGORY_COLORS[s.key]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {total === 0 ? (
        <div className="mt-6 rounded-2xl bg-white/10 p-4 text-sm text-cream-100/90">
          <p>Ende nuk keni asnjë lopë aktive. Shtoni të parën për të parë ndarjen sipas kategorisë.</p>
          <Button asChild size="lg" className="mt-3 bg-cream-100 text-forest-900 hover:bg-cream-200">
            <Link to="/lopet/e-re">
              <Plus /> Shto lopë
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {COW_CATEGORIES.map((c) => (
            <li key={c}>
              <Link
                to={`/lopet?category=${c}`}
                className="flex min-h-16 items-center gap-3 rounded-2xl bg-white/10 px-3.5 py-2.5 transition-colors hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-cream-100/40 focus-visible:outline-none"
              >
                <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[c] }} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block font-heading text-2xl leading-none font-semibold">{formatNumber(data.cowsByCategory[c])}</span>
                  <span className="mt-1 block truncate text-xs text-cream-100/80">{CATEGORY_LABELS_PLURAL[c]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
