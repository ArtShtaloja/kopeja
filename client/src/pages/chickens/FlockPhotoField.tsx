import { useEffect, useRef, useState } from 'react';
import { Bird, Camera, CircleCheck, ImagePlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { MAX_UPLOAD_BYTES, sq } from '@kopeja/shared';
import { Button } from '@/components/ui/button';

interface Props {
  /** URL of the photo already saved on the server (edit mode). */
  currentUrl: string | null;
  file: File | null;
  removed: boolean;
  onFileChange: (file: File | null) => void;
  onRemovedChange: (removed: boolean) => void;
}

const IMAGE_NAME = /\.(jpe?g|png|heic|heif)$/i;

/**
 * Photo picker for a flock. Nothing is uploaded here: the form uploads the chosen file
 * (or deletes the photo) after the flock itself has been saved.
 */
export function FlockPhotoField({ currentUrl, file, removed, onFileChange, onRemovedChange }: Props) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    if (!file) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    setPreviewFailed(false);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith('image/') && !IMAGE_NAME.test(f.name)) {
      toast.error(sq.flocks.photo.wrongType);
      return;
    }
    if (f.size > MAX_UPLOAD_BYTES) {
      toast.error(sq.flocks.photo.tooBig);
      return;
    }
    onFileChange(f);
    onRemovedChange(false);
  }

  const preview = file ? objectUrl : removed ? null : currentUrl;
  const hasPhoto = !!file || (!!currentUrl && !removed);

  return (
    <div className="space-y-3">
      <div className="relative grid aspect-[4/3] w-full max-w-sm place-items-center overflow-hidden rounded-2xl border border-dashed border-input bg-cream-100">
        {preview && !previewFailed ? (
          <img src={preview} alt={sq.flocks.photo.alt} className="size-full object-cover" onError={() => setPreviewFailed(true)} />
        ) : file ? (
          <div className="flex flex-col items-center gap-2 px-4 text-center text-sm text-forest-800">
            <CircleCheck className="size-8 text-forest-600" />
            <span className="font-semibold">{sq.flocks.photo.chosen}</span>
            <span className="max-w-full truncate text-xs text-muted-foreground">{file.name}</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Bird className="size-10 text-earth-400" />
            <span className="text-sm">{sq.flocks.photo.none}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => galleryRef.current?.click()}>
          <ImagePlus /> {sq.flocks.photo.gallery}
        </Button>
        <Button type="button" variant="outline" onClick={() => cameraRef.current?.click()}>
          <Camera /> {sq.flocks.photo.camera}
        </Button>
        {hasPhoto && (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={() => {
              onFileChange(null);
              onRemovedChange(!!currentUrl);
            }}
          >
            <Trash2 /> {sq.flocks.photo.remove}
          </Button>
        )}
      </div>

      <input
        ref={galleryRef}
        type="file"
        accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
