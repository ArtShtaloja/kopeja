import { Link } from 'react-router-dom';
import { Egg, Milk, Plus, Syringe } from 'lucide-react';
import { sq } from '@kopeja/shared';

const t = sq.dashboard.quick;

const base =
  'flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl border bg-card px-2 py-3 text-center text-sm font-semibold text-forest-900 shadow-soft transition-all outline-none hover:border-forest-300 hover:bg-forest-50 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px sm:min-h-20';

/** Big buttons for the four things done most often. */
export function QuickActions({ onRegisterVaccine }: { onRegisterVaccine: () => void }) {
  return (
    <section aria-labelledby="quick-title">
      <h2 id="quick-title" className="sr-only">
        {t.title}
      </h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Link to="/lopet/e-re" className={`${base} !border-forest-700 !bg-forest-700 !text-cream-50 hover:!bg-forest-800`}>
          <Plus className="size-5.5" />
          {t.addCow}
        </Link>
        <button type="button" onClick={onRegisterVaccine} className={base}>
          <Syringe className="size-5.5 text-forest-700" />
          {t.recordVaccine}
        </button>
        <Link to="/lopet/qumeshti/regjistro" className={base}>
          <Milk className="size-5.5 text-forest-700" />
          {t.recordMilk}
        </Link>
        <Link to="/pulat/vezet/regjistro" className={base}>
          <Egg className="size-5.5 text-earth-600" />
          {t.recordEggs}
        </Link>
      </div>
    </section>
  );
}
