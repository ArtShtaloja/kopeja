import { useState } from 'react';
import { Download, FileText, ImageOff, Pencil, Trash2 } from 'lucide-react';
import { DOC_TYPE_LABELS, formatDate, sq, type DocumentDTO, type DocType } from '@kopeja/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { documentFileUrl, documentThumbUrl, formatFileSize, isPdf } from './documentUtils';

const TYPE_STYLES: Record<DocType, string> = {
  PASSPORT: 'border-forest-200 bg-forest-50 text-forest-800',
  REGISTRATION: 'border-cream-400 bg-cream-200 text-earth-700',
  PURCHASE: 'border-earth-200 bg-earth-100 text-earth-700',
  HEALTH: 'border-red-200 bg-red-50 text-red-800',
  OTHER: 'border-border bg-muted text-muted-foreground',
};

/** "Nga vaksina: BVD · 12.03.2026" for files that were attached to a vaccine, treatment or vet visit. */
export function documentSourceLabel(doc: DocumentDTO): string | null {
  const r = doc.healthRecord;
  if (!r) return null;
  const date = formatDate(r.recordDate);
  if (r.kind === 'VACCINATION') return sq.documents.card.fromVaccine(r.label, date);
  if (r.kind === 'TREATMENT') return sq.documents.card.fromTreatment(r.label, date);
  return sq.documents.card.fromVisit(r.label, date);
}

function Thumb({ doc }: { doc: DocumentDTO }) {
  const [failed, setFailed] = useState(false);
  if (isPdf(doc.mime)) {
    return (
      <span className="flex size-full flex-col items-center justify-center gap-1 bg-red-50 text-red-700">
        <FileText className="size-10" />
        <span className="text-xs font-bold tracking-wider">{sq.documents.card.pdfLabel}</span>
      </span>
    );
  }
  if (!doc.hasThumb || failed) {
    return (
      <span className="grid size-full place-items-center bg-cream-200 text-earth-400">
        <ImageOff className="size-9" />
      </span>
    );
  }
  return (
    <img
      src={documentThumbUrl(doc.id)}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="size-full object-cover transition-transform duration-300 group-hover/thumb:scale-[1.03]"
    />
  );
}

interface Props {
  doc: DocumentDTO;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function DocumentCard({ doc, onOpen, onEdit, onDelete }: Props) {
  const source = documentSourceLabel(doc);
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-3xl border bg-card shadow-soft">
      <button
        type="button"
        onClick={onOpen}
        aria-label={sq.documents.card.view(doc.title)}
        className="group/thumb block aspect-[4/3] w-full overflow-hidden bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <Thumb doc={doc} />
      </button>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 font-sans text-[0.95rem] leading-snug font-semibold break-words text-forest-900">
          {doc.title}
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <Badge variant="outline" className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TYPE_STYLES[doc.docType]}`}>
            {DOC_TYPE_LABELS[doc.docType]}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {doc.docDate ? formatDate(doc.docDate) : sq.documents.card.noDate} · {formatFileSize(doc.sizeBytes)}
          </span>
        </div>
        {source && <p className="text-xs font-medium text-earth-700">{source}</p>}
        {doc.notes && <p className="line-clamp-2 text-xs text-muted-foreground">{doc.notes}</p>}
      </div>

      <div className="flex items-center gap-1 border-t px-2 py-1.5">
        <Button asChild variant="ghost" className="flex-1 justify-start">
          <a href={documentFileUrl(doc.id, true)} download aria-label={sq.documents.card.downloadLabel(doc.title)}>
            <Download /> {sq.documents.card.download}
          </a>
        </Button>
        <Button variant="ghost" size="icon" aria-label={sq.documents.card.editLabel(doc.title)} onClick={onEdit}>
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive"
          aria-label={sq.documents.card.removeLabel(doc.title)}
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      </div>
    </article>
  );
}
