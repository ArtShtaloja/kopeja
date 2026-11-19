import { MAX_UPLOAD_BYTES } from '@kopeja/shared';

export const DOC_ACCEPT = 'image/jpeg,image/png,image/heic,image/heif,application/pdf,.jpg,.jpeg,.png,.heic,.heif,.pdf';

const OK_EXT = /\.(jpe?g|png|heic|heif|pdf)$/i;
const OK_MIME = /^(image\/(jpeg|png|heic|heif)|application\/pdf)$/i;

/** Client-side pre-check (the server validates again). Returns accepted files and Albanian error texts. */
export function checkDocumentFiles(files: File[]): { accepted: File[]; errors: string[] } {
  const accepted: File[] = [];
  const errors: string[] = [];
  for (const f of files) {
    if (!OK_EXT.test(f.name) && !OK_MIME.test(f.type)) {
      errors.push(`"${f.name}" nuk lejohet. Lejohen vetëm JPG, PNG, HEIC dhe PDF.`);
    } else if (f.size > MAX_UPLOAD_BYTES) {
      errors.push(`"${f.name}" është shumë i madh (maksimumi 15 MB).`);
    } else {
      accepted.push(f);
    }
  }
  return { accepted, errors };
}

export const isPdf = (mime: string) => mime === 'application/pdf';

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString('de-DE', { maximumFractionDigits: 1 })} MB`;
}

export const documentFileUrl = (id: number, download = false) => `/api/documents/${id}/file${download ? '?download=1' : ''}`;
export const documentThumbUrl = (id: number) => `/api/documents/${id}/thumb`;
