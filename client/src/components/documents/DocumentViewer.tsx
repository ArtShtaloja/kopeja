import { ChevronLeft, ChevronRight, Download, ExternalLink } from 'lucide-react';
import { formatDate, type DocumentDTO } from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { documentFileUrl, formatFileSize, isPdf } from './documentUtils';

interface Props {
  documents: DocumentDTO[];
  /** Index of the open document, or null when closed. */
  index: number | null;
  onIndexChange: (index: number | null) => void;
}

/** Full-size viewer for photos and PDFs with previous/next, download and "open in a new tab". */
export function DocumentViewer({ documents, index, onIndexChange }: Props) {
  const doc = index !== null ? documents[index] : undefined;
  const many = documents.length > 1;
  const go = (delta: number) => index !== null && onIndexChange((index + delta + documents.length) % documents.length);

  return (
    <Dialog open={!!doc} onOpenChange={(o) => !o && onIndexChange(null)}>
      <DialogContent className="max-h-[94dvh] max-w-4xl gap-3 p-3 sm:p-4">
        <DialogTitle className="pr-8 text-base">{doc?.title ?? 'Dokument'}</DialogTitle>
        <DialogDescription className="sr-only">Pamje e zmadhuar e dokumentit</DialogDescription>
        {doc && (
          <>
            <div className="relative overflow-hidden rounded-2xl bg-muted">
              {isPdf(doc.mime) ? (
                <iframe
                  key={doc.id}
                  src={documentFileUrl(doc.id)}
                  title={doc.title}
                  className="h-[68dvh] w-full border-0 bg-white"
                />
              ) : (
                <img
                  key={doc.id}
                  src={documentFileUrl(doc.id)}
                  alt={doc.title}
                  className="mx-auto max-h-[68dvh] w-full object-contain"
                />
              )}
              {many && (
                <>
                  <button
                    type="button"
                    aria-label="Dokumenti i mëparshëm"
                    onClick={() => go(-1)}
                    className="absolute top-1/2 left-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow-soft"
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    type="button"
                    aria-label="Dokumenti tjetër"
                    onClick={() => go(1)}
                    className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow-soft"
                  >
                    <ChevronRight />
                  </button>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {doc.originalName} · {formatFileSize(doc.sizeBytes)}
                {doc.docDate ? ` · ${formatDate(doc.docDate)}` : ''}
                {many && index !== null ? ` · ${index + 1} nga ${documents.length}` : ''}
              </p>
              <div className="flex gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href={documentFileUrl(doc.id)} target="_blank" rel="noreferrer">
                    <ExternalLink /> Hap në skedë të re
                  </a>
                </Button>
                <Button asChild size="sm">
                  <a href={documentFileUrl(doc.id, true)} download>
                    <Download /> Shkarko
                  </a>
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
