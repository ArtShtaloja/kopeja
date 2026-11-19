import { useEffect, useRef, useState } from 'react';
import { Camera, FileText, ImageOff, Paperclip, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DOC_ACCEPT, checkDocumentFiles, formatFileSize, isPdf } from './documentUtils';

interface Props {
  files: File[];
  onChange: (files: File[]) => void;
  max?: number;
  disabled?: boolean;
}

function Preview({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const pdf = isPdf(file.type) || /\.pdf$/i.test(file.name);
  // Chrome cannot preview iPhone HEIC photos; they are converted to JPG when uploaded.
  const heic = /\.(heic|heif)$/i.test(file.name) || /heic|heif/i.test(file.type);
  // Create and revoke inside one effect so React StrictMode's double-run cannot leave a revoked URL behind.
  useEffect(() => {
    if (pdf || heic) return;
    const u = URL.createObjectURL(file);
    setUrl(u);
    setFailed(false);
    return () => URL.revokeObjectURL(u);
  }, [file, pdf, heic]);
  if (heic) {
    return (
      <span className="grid size-full place-items-center bg-forest-50 text-forest-700">
        <span className="flex flex-col items-center gap-1">
          <ImageOff className="size-6" />
          <span className="text-[0.7rem] font-bold tracking-wide">HEIC</span>
        </span>
      </span>
    );
  }
  if (pdf) {
    return (
      <span className="grid size-full place-items-center bg-red-50 text-red-700">
        <FileText className="size-7" />
      </span>
    );
  }
  if (!url) return <span className="block size-full bg-muted" />;
  return failed ? (
    <span className="grid size-full place-items-center bg-cream-200 text-earth-400">
      <ImageOff className="size-6" />
    </span>
  ) : (
    <img src={url} alt="" onError={() => setFailed(true)} className="size-full object-cover" />
  );
}

/**
 * Files chosen before a record is saved (uploaded right after saving). Accepts JPG, PNG, HEIC and PDF,
 * from the gallery/files or straight from the phone camera ("Bëj foto").
 */
export function DocumentPicker({ files, onChange, max = 10, disabled }: Props) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  function add(chosen: File[]) {
    const { accepted, errors } = checkDocumentFiles(chosen);
    errors.forEach((e) => toast.error(e));
    const room = max - files.length;
    if (accepted.length > room) toast.error(`Mund të shtoni deri në ${max} skedarë.`);
    if (room > 0 && accepted.length) onChange([...files, ...accepted.slice(0, room)]);
  }

  function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (chosen.length) add(chosen);
  }

  return (
    <div className="space-y-3">
      {files.length > 0 && (
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {files.map((f, i) => (
            <li key={`${f.name}-${f.lastModified}-${i}`} className="relative overflow-hidden rounded-2xl border bg-card">
              <div className="aspect-[4/3] w-full">
                <Preview file={f} />
              </div>
              <p className="truncate px-2.5 pt-1.5 text-xs font-medium">{f.name}</p>
              <p className="px-2.5 pb-1.5 text-[0.7rem] text-muted-foreground">{formatFileSize(f.size)}</p>
              <button
                type="button"
                aria-label="Hiq skedarin"
                onClick={() => onChange(files.filter((_, idx) => idx !== i))}
                className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-white/95 text-destructive shadow-soft"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={disabled || files.length >= max} onClick={() => galleryRef.current?.click()}>
          <Paperclip /> Zgjidh skedarë
        </Button>
        <Button type="button" variant="outline" disabled={disabled || files.length >= max} onClick={() => cameraRef.current?.click()}>
          <Camera /> Bëj foto
        </Button>
        <input ref={galleryRef} type="file" accept={DOC_ACCEPT} multiple hidden onChange={handle} />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={handle} />
      </div>
      <p className="text-xs text-muted-foreground">Formatet: JPG, PNG, HEIC, PDF (deri në 15 MB secili).</p>
    </div>
  );
}
