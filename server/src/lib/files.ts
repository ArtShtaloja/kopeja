import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import convert from 'heic-convert';
import multer from 'multer';
import sharp from 'sharp';
import { MAX_UPLOAD_BYTES } from '@kopeja/shared';
import { uploadRoot } from '../env';
import { AppError } from './http';

export type FileKind = 'jpeg' | 'png' | 'heic' | 'pdf';

/** Detect the real file type from its first bytes (never trust the client's MIME type). */
export function sniffFile(buf: Buffer): FileKind | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf.subarray(0, 4).toString('latin1') === '%PDF') return 'pdf';
  if (buf.subarray(4, 8).toString('latin1') === 'ftyp') {
    const brand = buf.subarray(8, 12).toString('latin1');
    if (['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1'].includes(brand)) return 'heic';
  }
  return null;
}

/** multer keeps uploads in memory; we validate and process them before writing to disk. */
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 10 },
});

const BAD_IMAGE = 'Lejohen vetëm foto JPG, PNG ose HEIC.';

async function toJpeg(buf: Buffer, kind: FileKind): Promise<Buffer> {
  if (kind === 'heic') {
    const out = await convert({ buffer: new Uint8Array(buf), format: 'JPEG', quality: 0.92 });
    return Buffer.from(out);
  }
  return buf;
}

/** Validates an uploaded image, converts it to a compressed JPG and builds a thumbnail. */
export async function processImage(buf: Buffer): Promise<{ full: Buffer; thumb: Buffer }> {
  const kind = sniffFile(buf);
  if (!kind || kind === 'pdf') throw new AppError(400, BAD_IMAGE);
  try {
    const source = await toJpeg(buf, kind);
    const base = () => sharp(source).rotate().flatten({ background: '#ffffff' });
    const full = await base()
      .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    const thumb = await base()
      .resize({ width: 400, height: 400, fit: 'cover', position: 'attention' })
      .jpeg({ quality: 76, mozjpeg: true })
      .toBuffer();
    return { full, thumb };
  } catch {
    throw new AppError(400, 'Fotoja nuk mund të lexohet. Provoni një foto tjetër.');
  }
}

export interface StoredImage {
  path: string; // relative to uploadRoot
  thumbPath: string;
  /** Size in bytes of the stored (compressed) image. */
  size: number;
}

/** Saves the processed image + thumbnail under uploads/<userId>/<folder>/. */
export async function storeImage(userId: number, folder: string, buf: Buffer): Promise<StoredImage> {
  const { full, thumb } = await processImage(buf);
  const id = crypto.randomUUID();
  const dir = path.join(String(userId), folder);
  await fs.mkdir(path.join(uploadRoot, dir), { recursive: true });
  const rel = path.join(dir, `${id}.jpg`);
  const relThumb = path.join(dir, `${id}_t.jpg`);
  await fs.writeFile(path.join(uploadRoot, rel), full);
  await fs.writeFile(path.join(uploadRoot, relThumb), thumb);
  return { path: rel, thumbPath: relThumb, size: full.length };
}

/** Resolves a stored relative path and makes sure it cannot escape the uploads folder. */
export function absoluteUploadPath(rel: string): string {
  const abs = path.resolve(uploadRoot, rel);
  if (!abs.startsWith(uploadRoot + path.sep)) throw new AppError(404, 'Skedari nuk u gjet.');
  return abs;
}

export async function removeStored(...rels: (string | null | undefined)[]): Promise<void> {
  await Promise.all(
    rels
      .filter((r): r is string => !!r)
      .map((r) => fs.rm(absoluteUploadPath(r), { force: true }).catch(() => {})),
  );
}

/** multer decodes file names as latin1; browsers send UTF-8 (ë, ç ...). */
export function decodeUploadName(name: string): string {
  try {
    return Buffer.from(name, 'latin1').toString('utf8');
  } catch {
    return name;
  }
}

/** Writes raw bytes (used for PDFs) under uploads/<userId>/<folder>/. */
export async function storeRawFile(userId: number, folder: string, buf: Buffer, ext: string): Promise<string> {
  const dir = path.join(String(userId), folder);
  await fs.mkdir(path.join(uploadRoot, dir), { recursive: true });
  const rel = path.join(dir, `${crypto.randomUUID()}.${ext}`);
  await fs.writeFile(path.join(uploadRoot, rel), buf);
  return rel;
}
