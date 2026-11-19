import { Router, type Request, type Response } from 'express';
import { documentEditSchema, documentMetaSchema, type DocumentDTO } from '@kopeja/shared';
import { prisma } from '../db';
import { uploadRoot } from '../env';
import { AppError, paramId, uid } from '../lib/http';
import { dateIn, textIn } from '../lib/serialize';
import { removeStored, upload } from '../lib/files';
import {
  deleteDocumentRows,
  documentInclude,
  storeDocumentFile,
  titleFromFile,
  toDocumentDTO,
} from '../lib/documents';
import { sq } from '@kopeja/shared';

/**
 * Document files are only ever served here, after checking the document belongs to the logged-in
 * user. The uploads folder is never exposed directly.
 */
export const documentsRouter = Router();

function contentDisposition(kind: 'inline' | 'attachment', filename: string): string {
  const ascii = filename.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

function sendStored(res: Response, rel: string, mime: string, filename: string, download: boolean) {
  res.sendFile(
    rel,
    {
      root: uploadRoot,
      headers: {
        'Content-Type': mime,
        'Content-Disposition': contentDisposition(download ? 'attachment' : 'inline', filename),
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    },
    (err) => {
      if (err && !res.headersSent) res.status(404).json({ message: sq.errors.files.notFound });
    },
  );
}

async function ownedDocument(userId: number, id: number) {
  const doc = await prisma.document.findFirst({ where: { id, userId } });
  if (!doc) throw new AppError(404, sq.errors.files.documentNotFound);
  return doc;
}

documentsRouter.get('/:id/file', async (req, res) => {
  const doc = await ownedDocument(uid(req), paramId(req));
  sendStored(res, doc.path, doc.mime, doc.originalName, req.query.download === '1');
});

documentsRouter.get('/:id/thumb', async (req, res) => {
  const doc = await ownedDocument(uid(req), paramId(req));
  if (!doc.thumbPath) throw new AppError(404, sq.errors.files.noThumbnail);
  sendStored(res, doc.thumbPath, 'image/jpeg', `miniature-${doc.id}.jpg`, false);
});

documentsRouter.put('/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const input = documentEditSchema.parse(req.body);
  await ownedDocument(userId, id);
  const doc = await prisma.document.update({
    where: { id },
    data: { title: input.title, docType: input.docType, docDate: dateIn(input.docDate), notes: textIn(input.notes) },
    include: documentInclude,
  });
  res.json(toDocumentDTO(doc));
});

documentsRouter.delete('/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  await ownedDocument(userId, id);
  await deleteDocumentRows(userId, { id });
  res.json({ ok: true });
});

// ---------------------------------------------------------------- per-animal routes

/** Lists every document of an animal: general ones plus those attached to its vaccines and treatments. */
export async function listAnimalDocuments(req: Request, res: Response, kind: 'cow' | 'flock') {
  const userId = uid(req);
  const id = paramId(req);
  await assertAnimal(userId, kind, id);
  const rows = await prisma.document.findMany({
    where: { userId, ...(kind === 'cow' ? { cowId: id } : { flockId: id }) },
    include: documentInclude,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
  const out: DocumentDTO[] = rows.map(toDocumentDTO);
  res.json(out);
}

/** General documents (passport, registration, purchase papers, other). Fields: files[] + title/docType/docDate/notes. */
export async function uploadAnimalDocuments(req: Request, res: Response, kind: 'cow' | 'flock') {
  const userId = uid(req);
  const id = paramId(req);
  await assertAnimal(userId, kind, id);
  const files = (req.files ?? []) as Express.Multer.File[];
  if (!files.length) throw new AppError(400, sq.errors.files.chooseFile);
  // Multipart forms only contain the fields the user filled in, so missing ones fall back to defaults.
  const meta = documentMetaSchema.parse({ title: '', docType: 'OTHER', docDate: '', notes: '', ...(req.body ?? {}) });

  const stored = [];
  try {
    for (const f of files) stored.push(await storeDocumentFile(userId, f));
  } catch (err) {
    for (const s of stored) await removeStored(s.path, s.thumbPath);
    throw err;
  }
  await prisma.document.createMany({
    data: stored.map((s, i) => ({
      userId,
      cowId: kind === 'cow' ? id : null,
      flockId: kind === 'flock' ? id : null,
      title: meta.title ? (stored.length > 1 ? `${meta.title} (${i + 1})` : meta.title) : titleFromFile(s.originalName),
      docType: meta.docType,
      docDate: dateIn(meta.docDate),
      notes: textIn(meta.notes),
      originalName: s.originalName,
      mime: s.mime,
      sizeBytes: s.sizeBytes,
      path: s.path,
      thumbPath: s.thumbPath,
    })),
  });
  await listAnimalDocuments(req, res, kind);
}

async function assertAnimal(userId: number, kind: 'cow' | 'flock', id: number) {
  const found =
    kind === 'cow'
      ? await prisma.cow.findFirst({ where: { id, userId }, select: { id: true } })
      : await prisma.flock.findFirst({ where: { id, userId }, select: { id: true } });
  if (!found) throw new AppError(404, kind === 'cow' ? sq.errors.cows.notFound : sq.errors.flocks.notFound);
}

export const documentUpload = upload.array('files', 10);
