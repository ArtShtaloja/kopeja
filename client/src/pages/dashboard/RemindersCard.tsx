import { Bell } from 'lucide-react';

/** Reminders (vaccines, checkups) arrive in a later step; this keeps their place on the dashboard. */
export function RemindersCard({ className = '' }: { className?: string }) {
  return (
    <section className={`rounded-3xl border bg-card p-5 shadow-soft sm:p-6 ${className}`}>
      <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-forest-900">
        <Bell className="size-5 text-earth-500" /> Kujtesat
      </h2>
      <div className="mt-4 rounded-2xl border border-dashed bg-cream-100/60 p-5 text-center">
        <p className="text-sm font-semibold text-forest-900">Nuk ka kujtesa për momentin</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Kur të regjistroni vaksinat dhe trajtimet, afatet e radhës do të shfaqen këtu që të mos ju harrohet asnjë.
        </p>
      </div>
    </section>
  );
}
