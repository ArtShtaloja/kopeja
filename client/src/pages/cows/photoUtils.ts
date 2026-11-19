import { MAX_UPLOAD_BYTES, sq } from '@kopeja/shared';

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/heic,image/heif,.jpg,.jpeg,.png,.heic,.heif';

const OK_EXT = /\.(jpe?g|png|heic|heif)$/i;
const OK_MIME = /^image\/(jpeg|png|heic|heif)$/i;

/** Client-side pre-check (the server validates again). Returns accepted files and Albanian error texts. */
export function checkImageFiles(files: File[]): { accepted: File[]; errors: string[] } {
  const accepted: File[] = [];
  const errors: string[] = [];
  for (const f of files) {
    if (!OK_EXT.test(f.name) && !OK_MIME.test(f.type)) {
      errors.push(sq.cows.photos.notAllowed(f.name));
    } else if (f.size > MAX_UPLOAD_BYTES) {
      errors.push(sq.cows.photos.tooBig(f.name));
    } else {
      accepted.push(f);
    }
  }
  return { accepted, errors };
}
