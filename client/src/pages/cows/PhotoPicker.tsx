import { useEffect, useState } from 'react';
import { ImageOff, Star, X } from 'lucide-react';
import { toast } from 'sonner';
import { MAX_PHOTOS_PER_COW } from '@kopeja/shared';
import { PhotoButtons } from './PhotoButtons';
import { checkImageFiles } from './photoUtils';

interface Props {
  files: File[];
  onChange: (files: File[]) => void;
}

function Preview({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // Create and revoke inside one effect so React StrictMode's double-run cannot leave a revoked URL behind.
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    setFailed(false);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  if (!url) return <span className="block size-full bg-muted" />;
  return failed ? (
    <span className="grid size-full place-items-center bg-cream-200 text-earth-400">
      <ImageOff className="size-7" />
    </span>
  ) : (
    <img src={url} alt={file.name} onError={() => setFailed(true)} className="size-full object-cover" />
  );
}

/** Photos chosen while adding a new cow. They are uploaded right after the cow is saved. */
export function PhotoPicker({ files, onChange }: Props) {
  function add(chosen: File[]) {
    const { accepted, errors } = checkImageFiles(chosen);
    errors.forEach((e) => toast.error(e));
    const room = MAX_PHOTOS_PER_COW - files.length;
    if (accepted.length > room) toast.error(`Mund të shtoni deri në ${MAX_PHOTOS_PER_COW} foto.`);
    if (room > 0 && accepted.length) onChange([...files, ...accepted.slice(0, room)]);
  }

  return (
    <div className="space-y-4">
      {files.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {files.map((f, i) => (
            <li
              key={`${f.name}-${f.lastModified}-${i}`}
              className="group relative aspect-square overflow-hidden rounded-2xl border bg-muted"
            >
              <Preview file={f} />
              {i === 0 && (
                <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-forest-700 px-2 py-0.5 text-[0.7rem] font-semibold text-white">
                  <Star className="size-3 fill-current" /> Kryesore
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/60 to-transparent p-1.5 pt-6">
                {i > 0 ? (
                  <button
                    type="button"
                    onClick={() => onChange([f, ...files.filter((_, idx) => idx !== i)])}
                    className="rounded-full bg-white/90 px-2 py-1 text-[0.7rem] font-semibold text-forest-800"
                  >
                    Bëje kryesore
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  aria-label="Hiq foton"
                  onClick={() => onChange(files.filter((_, idx) => idx !== i))}
                  className="grid size-7 place-items-center rounded-full bg-white/90 text-destructive"
                >
                  <X className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <PhotoButtons onFiles={add} disabled={files.length >= MAX_PHOTOS_PER_COW} />
      <p className="text-xs text-muted-foreground">
        Foto e parë është foto kryesore. Formatet: JPG, PNG, HEIC (deri në 15 MB secila).
      </p>
    </div>
  );
}
