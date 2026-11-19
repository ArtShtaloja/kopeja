import { formatAge, formatDate, formatNumber, FLOCK_PURPOSE_LABELS, type FlockDTO } from '@kopeja/shared';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_1fr] gap-x-4 gap-y-1 border-b border-border/70 py-3.5 last:border-0 sm:grid-cols-[12rem_1fr]">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm font-semibold break-words text-forest-900">{children}</dd>
    </div>
  );
}

export function FlockInfoTab({ flock }: { flock: FlockDTO }) {
  return (
    <div className="space-y-4">
      <section className="rounded-3xl border bg-card px-5 py-2 shadow-soft sm:px-6">
        <dl>
          <Row label="Raca">{flock.breed ?? '—'}</Row>
          <Row label="Qëllimi">{FLOCK_PURPOSE_LABELS[flock.purpose]}</Row>
          <Row label="Data e marrjes">
            {formatDate(flock.acquiredDate)}
            {flock.acquiredDate && (
              <span className="ml-2 font-normal text-muted-foreground">({formatAge(flock.acquiredDate)} më parë)</span>
            )}
          </Row>
          <Row label="Numri fillestar">{formatNumber(flock.startingCount)}</Row>
          <Row label="Numri aktual">{formatNumber(flock.currentCount)}</Row>
          <Row label="Vendndodhja">{flock.locationName ?? '—'}</Row>
          <Row label="Shtuar në sistem">{formatDate(flock.createdAt)}</Row>
        </dl>
      </section>

      <section className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
        <h2 className="font-heading text-lg font-semibold text-forest-900">Shënime</h2>
        {flock.notes ? (
          <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">{flock.notes}</p>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Nuk ka shënime për këtë tufë.</p>
        )}
      </section>
    </div>
  );
}
