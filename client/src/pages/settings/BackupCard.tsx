import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Loader2, ShieldAlert, ShieldCheck, TerminalSquare } from 'lucide-react';
import { toast } from 'sonner';
import { formatDateTime, sq } from '@kopeja/shared';
import { formatFileSize } from '@/components/documents/documentUtils';
import { Button } from '@/components/ui/button';
import { SettingsCard } from './SettingsCard';
import { useDownload } from './downloadFile';

const STORAGE_KEY = 'kopeja:last-backup';

function readLast(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // private window / blocked storage
  }
}

function writeLast(iso: string) {
  try {
    localStorage.setItem(STORAGE_KEY, iso);
  } catch {
    /* storage unavailable: the date simply is not remembered */
  }
}

/** Full backup: one ZIP with all data and all uploaded files, plus how to restore it. */
export function BackupCard() {
  const [last, setLast] = useState<string | null>(null);
  const { busy, bytes, run } = useDownload();

  useEffect(() => setLast(readLast()), []);

  async function download() {
    const result = await run('/api/backup/download', 'kopeja-kopje-rezerve.zip', sq.backup.failed);
    if (!result) return;
    const now = new Date().toISOString();
    writeLast(now);
    setLast(now);
    toast.success(sq.backup.downloaded(result.fileName, formatFileSize(result.size)));
  }

  return (
    <SettingsCard icon={ShieldCheck} title={sq.backup.title} description={sq.backup.description}>
      <div className="space-y-5">
        <div className="rounded-2xl bg-forest-50 p-4">
          <p className="mb-2 text-sm font-semibold text-forest-900">{sq.backup.contains.title}</p>
          <ul className="space-y-1.5">
            {sq.backup.contains.items.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-forest-900/90">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-forest-600" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-2.5 text-xs text-muted-foreground">{sq.backup.contains.notIncluded}</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button size="lg" onClick={download} disabled={busy} className="w-full sm:w-auto">
            {busy ? <Loader2 className="animate-spin" /> : <Download />}
            {busy ? (bytes > 0 ? sq.backup.progress(formatFileSize(bytes)) : sq.backup.downloading) : sq.backup.download}
          </Button>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {last ? sq.backup.last.value(formatDateTime(last)) : sq.backup.last.never}
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-4">
          <p className="mb-1 text-sm font-semibold text-forest-900">{sq.backup.advice.title}</p>
          <p className="text-sm text-muted-foreground">{sq.backup.advice.body}</p>
        </div>

        <div className="rounded-2xl border-2 border-destructive/30 bg-destructive/5 p-4">
          <p className="mb-1.5 flex items-start gap-2 text-sm font-bold text-destructive">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            {sq.backup.restore.warning}
          </p>
          <p className="mb-2 text-sm font-semibold text-foreground">{sq.backup.restore.title}</p>
          <p className="mb-2 text-sm text-muted-foreground">{sq.backup.restore.body}</p>
          <div className="mb-3 flex items-center gap-2 overflow-x-auto rounded-xl bg-forest-950 px-3.5 py-3 font-mono text-sm text-cream-100">
            <TerminalSquare className="size-4 shrink-0 text-forest-300" />
            <code className="whitespace-nowrap">{sq.backup.restore.command}</code>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {sq.backup.restore.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </div>
      </div>
    </SettingsCard>
  );
}
