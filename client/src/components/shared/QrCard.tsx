import { useState } from 'react';
import { Download, ExternalLink, FileText, Loader2, QrCode, TriangleAlert } from 'lucide-react';
import { sq } from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import { qrUrl, useAppConfig } from '@/lib/queries';

const t = sq.breeding;

interface QrCardProps {
  kind: 'cow' | 'flock';
  id: number;
  /** Name shown in the image's alt text, e.g. "Bardha · XK-10420003". */
  label: string;
}

/** The animal's QR code with a download button. It opens the profile at APP_URL (login still required). */
export function QrCard({ kind, id, label }: QrCardProps) {
  const config = useAppConfig();
  const [attempt, setAttempt] = useState(0);
  // Loading state is derived from which image (animal + retry) has reported back, so there is no
  // effect that could race with an already cached image.
  const imageKey = `${kind}-${id}-${attempt}`;
  const [result, setResult] = useState<{ key: string; ok: boolean } | null>(null);
  const state: 'loading' | 'ready' | 'error' = result?.key === imageKey ? (result.ok ? 'ready' : 'error') : 'loading';

  const target = config.data ? `${config.data.appUrl}/${kind === 'cow' ? 'lopet' : 'pulat'}/${id}` : null;

  return (
    <section className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
      <header className="mb-4 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-forest-50 text-forest-700">
          <QrCode className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-heading text-xl font-semibold text-forest-900">{t.qr.title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {kind === 'cow' ? t.qr.descriptionCow : t.qr.descriptionFlock}
          </p>
        </div>
      </header>

      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <div className="relative grid size-48 shrink-0 place-items-center overflow-hidden rounded-2xl border bg-white p-2">
          {state === 'loading' && (
            <span className="absolute inset-0 grid place-items-center text-muted-foreground" role="status">
              <span className="flex flex-col items-center gap-2 text-xs">
                <Loader2 className="size-6 animate-spin" />
                {t.qr.loading}
              </span>
            </span>
          )}
          {state === 'error' ? (
            <div className="flex flex-col items-center gap-2 px-2 text-center text-sm text-destructive" role="alert">
              <TriangleAlert className="size-6" />
              {t.qr.loadError}
              <Button type="button" variant="outline" size="sm" onClick={() => setAttempt((a) => a + 1)}>
                {t.qr.retry}
              </Button>
            </div>
          ) : (
            <img
              key={imageKey}
              src={qrUrl(kind, id, 360)}
              alt={t.qr.alt(label)}
              width={176}
              height={176}
              onLoad={() => setResult({ key: imageKey, ok: true })}
              onError={() => setResult({ key: imageKey, ok: false })}
              className={`size-44 object-contain ${state === 'ready' ? '' : 'opacity-0'}`}
            />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
          {target && (
            <p className="text-sm break-all text-muted-foreground">
              <span className="font-semibold text-forest-900">{t.qr.target}: </span>
              {target}
            </p>
          )}
          <Button asChild variant="outline" size="lg">
            <a href={qrUrl(kind, id, 800, true)} download>
              <Download /> {t.qr.download}
            </a>
          </Button>
          {config.data?.qrPointsToLocalhost && (
            <p
              role="note"
              className="flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-left text-sm font-medium text-amber-900"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              {t.qr.localhostWarning}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

interface ReportButtonsProps {
  kind: 'cow' | 'flock';
  id: number;
  className?: string;
}

/** "Raport PDF": open the animal's full record in a new tab, or download it. */
export function ReportButtons({ kind, id, className = '' }: ReportButtonsProps) {
  const url = `/api/reports/${kind}/${id}/pdf`;
  return (
    <div role="group" aria-label={t.report.title} className={`rounded-xl border bg-card p-1.5 ${className}`}>
      <p className="flex items-center gap-1.5 px-1.5 pt-0.5 pb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        <FileText className="size-3.5 text-forest-700" />
        {t.report.title}
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        <Button asChild variant="outline" size="sm" className="h-10">
          <a href={url} target="_blank" rel="noreferrer" aria-label={t.report.openLabel}>
            <ExternalLink /> {t.report.open}
          </a>
        </Button>
        <Button asChild variant="outline" size="sm" className="h-10">
          <a href={`${url}?download=1`} download aria-label={t.report.downloadLabel}>
            <Download /> {t.report.download}
          </a>
        </Button>
      </div>
    </div>
  );
}
