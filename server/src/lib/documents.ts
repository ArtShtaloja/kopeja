import type { Prisma } from '@prisma/client';
import type { DocumentDTO, HealthKind } from '@kopeja/shared';
import { prisma } from '../db';
import { AppError } from './http';
import { dateOut } from './serialize';
import { decodeUploadName, removeStored, sniffFile, storeImage, storeRawFile } from './files';
import { sq } from '@kopeja/shared';

export interface StoredDocFile {
  path: string;
  thumbPath: string | null;
  mime: string;
  sizeBytes: number;
  originalName: string;
}

/** Validates an uploaded JPG/PNG/HEIC/PDF and stores it (images become compressed JPG + thumbnail). */
export async function storeDocumentFile(userId: number, file: Express.Multer.File): Promise<StoredDocFile> {
  const kind = sniffFile(file.buffer);
  if (!kind) throw new AppError(400, sq.errors.files.badDocument);
  const name = decodeUploadName(file.originalname || 'dokument');
  if (kind === 'pdf') {
    const rel = await storeRawFile(userId, 'docs', file.buffer, 'pdf');
    return { path: rel, thumbPath: null, mime: 'application/pdf', sizeBytes: file.buffer.length, originalName: name };
  }
  const img = await storeImage(userId, 'docs', file.buffer);
  // HEIC/PNG are stored as JPG, so the download name follows
  const originalName = /\.jpe?g$/i.test(name) ? name : `${name.replace(/\.[^.]+$/, '')}.jpg`;
  return { path: img.path, thumbPath: img.thumbPath, mime: 'image/jpeg', sizeBytes: img.size, originalName };
}

export function titleFromFile(originalName: string): string {
  return originalName.replace(/\.[^.]+$/, '').slice(0, 160) || sq.common.defaults.document;
}

/**
 * Deletes document rows and, for every stored file that no other row uses any more
 * (bulk vaccination shares one file between many rows), removes the file from disk.
 */
export async function deleteDocumentRows(userId: number, where: Prisma.DocumentWhereInput): Promise<number> {
  const rows = await prisma.document.findMany({
    where: { ...where, userId },
    select: { id: true, path: true, thumbPath: true },
  });
  if (!rows.length) return 0;
  await prisma.document.deleteMany({ where: { id: { in: rows.map((r) => r.id) }, userId } });
  const files = new Map<string, string | null>();
  for (const r of rows) files.set(r.path, r.thumbPath);
  for (const [filePath, thumbPath] of files) {
    const stillUsed = await prisma.document.count({ where: { userId, path: filePath } });
    if (stillUsed === 0) await removeStored(filePath, thumbPath);
  }
  return rows.length;
}

export const documentInclude = {
  healthRecord: {
    select: { id: true, kind: true, recordDate: true, vaccineName: true, diagnosis: true, medicine: true },
  },
} satisfies Prisma.DocumentInclude;
export type DocumentRow = Prisma.DocumentGetPayload<{ include: typeof documentInclude }>;

function recordLabel(r: NonNullable<DocumentRow['healthRecord']>): string {
  return r.kind === 'VACCINATION' ? (r.vaccineName ?? sq.common.defaults.vaccine) : (r.diagnosis ?? r.medicine ?? sq.common.defaults.treatment);
}

export function toDocumentDTO(d: DocumentRow): DocumentDTO {
  return {
    id: d.id,
    title: d.title,
    docType: d.docType,
    docDate: dateOut(d.docDate),
    notes: d.notes,
    originalName: d.originalName,
    mime: d.mime,
    sizeBytes: d.sizeBytes,
    hasThumb: !!d.thumbPath,
    healthRecordId: d.healthRecordId,
    healthRecord: d.healthRecord
      ? {
          id: d.healthRecord.id,
          kind: d.healthRecord.kind as HealthKind,
          recordDate: dateOut(d.healthRecord.recordDate)!,
          label: recordLabel(d.healthRecord),
        }
      : null,
    createdAt: d.createdAt.toISOString(),
  };
}
