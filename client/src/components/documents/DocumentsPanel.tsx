import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FileText, FolderOpen, Plus, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { DOC_TYPES, DOC_TYPE_LABELS, sq, type DocType, type DocumentDTO } from '@kopeja/shared';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { keys, useAnimalDocuments } from '@/lib/queries';
import { DocumentCard } from './DocumentCard';
import { DocumentEditDialog } from './DocumentEditDialog';
import { DocumentUploadDialog } from './DocumentUploadDialog';
import { DocumentViewer } from './DocumentViewer';
import { checkDocumentFiles } from './documentUtils';

interface Props {
  kind: 'cow' | 'flock';
  id: number;
  /** False for archived animals: the panel stays usable but says so. */
  active?: boolean;
}

type Filter = DocType | 'ALL';

/** Every file of a cow or flock in one place: general documents plus files from vaccines and treatments. */
export function DocumentsPanel({ kind, id, active = true }: Props) {
  const qc = useQueryClient();
  const query = useAnimalDocuments(kind, id);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [viewer, setViewer] = useState<number | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [dropped, setDropped] = useState<File[] | undefined>(undefined);
  const [editing, setEditing] = useState<DocumentDTO | null>(null);
  const [deleting, setDeleting] = useState<DocumentDTO | null>(null);
  const [dragging, setDragging] = useState(false);

  const docs = query.data ?? [];
  const counts = useMemo(() => {
    const c: Record<Filter, number> = { ALL: docs.length, PASSPORT: 0, REGISTRATION: 0, PURCHASE: 0, HEALTH: 0, OTHER: 0 };
    for (const d of docs) c[d.docType] += 1;
    return c;
  }, [docs]);
  const filtered = filter === 'ALL' ? docs : docs.filter((d) => d.docType === filter);

  function refreshAfterChange() {
    void qc.invalidateQueries({ queryKey: keys.documents(kind, id) });
    void qc.invalidateQueries({ queryKey: kind === 'cow' ? keys.cowEvents(id) : keys.flockEvents(id) });
    void qc.invalidateQueries({ queryKey: keys.health });
    void qc.invalidateQueries({ queryKey: ['documents'] });
  }

  const remove = useMutation({
    mutationFn: (d: DocumentDTO) => api.delete(`/documents/${d.id}`),
    onSuccess: () => {
      refreshAfterChange();
      toast.success(sq.documents.remove.done);
      setDeleting(null);
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  function openUpload(files?: File[]) {
    setDropped(files);
    setUploadOpen(true);
  }

  // Drag and drop files onto the panel (desktop shortcut)
  const isFileDrag = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes('Files');
  function onDrop(e: React.DragEvent) {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    setDragging(false);
    const { accepted, errors } = checkDocumentFiles(Array.from(e.dataTransfer.files));
    errors.forEach((m) => toast.error(m));
    if (accepted.length) openUpload(accepted);
  }

  return (
    <section
      aria-label={sq.documents.panel.title}
      className="relative space-y-5"
      onDragEnter={(e) => isFileDrag(e) && (e.preventDefault(), setDragging(true))}
      onDragOver={(e) => isFileDrag(e) && e.preventDefault()}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="font-heading text-xl font-semibold text-forest-900">{sq.documents.panel.title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {kind === 'cow' ? sq.documents.panel.descriptionCow : sq.documents.panel.descriptionFlock}
          </p>
        </div>
        <Button size="lg" onClick={() => openUpload()} className="w-full sm:w-auto">
          <Plus /> {sq.documents.panel.add}
        </Button>
      </header>

      {!active && (
        <p className="rounded-2xl border border-earth-200 bg-earth-100/60 px-4 py-3 text-sm text-earth-800">
          {sq.documents.panel.archivedNote}
        </p>
      )}

      {query.isPending ? (
        <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Duke ngarkuar">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-72 rounded-3xl" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState message={sq.documents.panel.loadError} onRetry={() => void query.refetch()} />
      ) : docs.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title={sq.documents.panel.emptyTitle}
          description={sq.documents.panel.emptyText}
          action={
            <Button size="lg" onClick={() => openUpload()}>
              <Plus /> {sq.documents.panel.add}
            </Button>
          }
        />
      ) : (
        <>
          <div role="group" aria-label={sq.documents.panel.filtersLabel} className="flex flex-wrap gap-2">
            {(['ALL', ...DOC_TYPES] as Filter[]).map((f) => {
              const selected = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFilter(f)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
                    selected
                      ? 'border-forest-600 bg-forest-50 text-forest-800 ring-1 ring-forest-600'
                      : 'border-input bg-card text-foreground/80 hover:border-forest-300 hover:bg-forest-50/60'
                  }`}
                >
                  {f === 'ALL' ? sq.documents.panel.filterAll : DOC_TYPE_LABELS[f]}
                  <span className={`text-xs ${selected ? 'text-forest-700' : 'text-muted-foreground'}`}>{counts[f]}</span>
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={sq.documents.panel.emptyFilteredTitle}
              description={sq.documents.panel.emptyFilteredText}
              className="py-8"
            />
          ) : (
            <>
              <p className="text-sm text-muted-foreground">{sq.documents.panel.countLabel(filtered.length)}</p>
              <ul className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">
                {filtered.map((d, i) => (
                  <li key={d.id} className="min-w-0">
                    <DocumentCard
                      doc={d}
                      onOpen={() => setViewer(i)}
                      onEdit={() => setEditing(d)}
                      onDelete={() => setDeleting(d)}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-3xl border-2 border-dashed border-forest-500 bg-forest-50/90 text-center">
          <div>
            <UploadCloud className="mx-auto size-10 text-forest-600" />
            <p className="mt-2 font-heading text-lg font-semibold text-forest-900">{sq.documents.panel.dropTitle}</p>
            <p className="text-sm text-muted-foreground">{sq.documents.panel.dropText}</p>
          </div>
        </div>
      )}

      <DocumentViewer documents={filtered} index={viewer} onIndexChange={setViewer} />

      <DocumentUploadDialog open={uploadOpen} onOpenChange={setUploadOpen} kind={kind} id={id} initialFiles={dropped} />

      <DocumentEditDialog doc={editing} onClose={() => setEditing(null)} onSaved={refreshAfterChange} />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={deleting ? sq.documents.remove.title(deleting.title) : ''}
        description={deleting?.healthRecordId ? sq.documents.remove.textFromHealth : sq.documents.remove.textGeneral}
        confirmLabel={sq.documents.remove.confirm}
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </section>
  );
}
