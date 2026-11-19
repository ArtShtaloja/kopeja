import { Router, type Response } from 'express';
import { prisma } from '../db';
import { uploadRoot } from '../env';
import { AppError, paramId, uid } from '../lib/http';
import { sq } from '@kopeja/shared';

/**
 * Private files are only ever served through these routes, after checking the file
 * belongs to the logged-in user. The uploads folder itself is never exposed.
 */
export const filesRouter = Router();

function send(res: Response, rel: string) {
  res.sendFile(
    rel,
    {
      root: uploadRoot,
      headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' },
    },
    (err) => {
      if (err && !res.headersSent) res.status(404).json({ message: sq.errors.files.notFound });
    },
  );
}

async function cowPhoto(userId: number, id: number) {
  const photo = await prisma.cowPhoto.findFirst({ where: { id, userId } });
  if (!photo) throw new AppError(404, sq.errors.files.photoNotFound);
  return photo;
}

filesRouter.get('/cow-photos/:id', async (req, res) => {
  send(res, (await cowPhoto(uid(req), paramId(req))).path);
});
filesRouter.get('/cow-photos/:id/thumb', async (req, res) => {
  send(res, (await cowPhoto(uid(req), paramId(req))).thumbPath);
});

async function flockPhoto(userId: number, id: number) {
  const flock = await prisma.flock.findFirst({ where: { id, userId }, select: { photoPath: true, thumbPath: true } });
  if (!flock?.photoPath || !flock.thumbPath) throw new AppError(404, sq.errors.files.photoNotFound);
  return { path: flock.photoPath, thumbPath: flock.thumbPath };
}

filesRouter.get('/flocks/:id', async (req, res) => {
  send(res, (await flockPhoto(uid(req), paramId(req))).path);
});
filesRouter.get('/flocks/:id/thumb', async (req, res) => {
  send(res, (await flockPhoto(uid(req), paramId(req))).thumbPath);
});
