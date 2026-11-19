import { useRef } from 'react';
import { Camera, ImagePlus } from 'lucide-react';
import { sq } from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import { IMAGE_ACCEPT } from './photoUtils';

interface Props {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
}

/** "Zgjidh foto" (gallery, multiple) and "Bëj foto" (opens the phone camera). */
export function PhotoButtons({ onFiles, disabled }: Props) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ''; // allow choosing the same file again
    if (files.length) onFiles(files);
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" disabled={disabled} onClick={() => galleryRef.current?.click()}>
        <ImagePlus /> {sq.cows.photos.gallery}
      </Button>
      <Button type="button" variant="outline" disabled={disabled} onClick={() => cameraRef.current?.click()}>
        <Camera /> {sq.cows.photos.camera}
      </Button>
      <input ref={galleryRef} type="file" accept={IMAGE_ACCEPT} multiple hidden onChange={handle} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={handle} />
    </div>
  );
}
