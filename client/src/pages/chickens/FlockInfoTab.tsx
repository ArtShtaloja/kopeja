import { formatAge, formatDate, formatNumber, FLOCK_PURPOSE_LABELS, sq, type FlockDTO } from '@kopeja/shared';
import { QrCard } from '@/components/shared/QrCard';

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
          <Row label={sq.flocks.info.breed}>{flock.breed ?? '—'}</Row>
          <Row label={sq.flocks.info.purpose}>{FLOCK_PURPOSE_LABELS[flock.purpose]}</Row>
          <Row label={sq.flocks.info.acquired}>
            {formatDate(flock.acquiredDate)}
            {flock.acquiredDate && (
              <span className="ml-2 font-normal text-muted-foreground">{sq.flocks.info.ago(formatAge(flock.acquiredDate))}</span>
            )}
          </Row>
          <Row label={sq.flocks.info.startingCount}>{formatNumber(flock.startingCount)}</Row>
          <Row label={sq.flocks.info.currentCount}>{formatNumber(flock.currentCount)}</Row>
          <Row label={sq.flocks.info.location}>{flock.locationName ?? '—'}</Row>
          <Row label={sq.flocks.info.createdAt}>{formatDate(flock.createdAt)}</Row>
        </dl>
      </section>

      <section className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
        <h2 className="font-heading text-lg font-semibold text-forest-900">{sq.flocks.info.notes}</h2>
        {flock.notes ? (
          <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">{flock.notes}</p>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">{sq.flocks.info.noNotes}</p>
        )}
      </section>

      <QrCard kind="flock" id={flock.id} label={flock.name} />
    </div>
  );
}
