import { Router } from 'express';
import QRCode from 'qrcode';
import type { AppConfigDTO } from '@kopeja/shared';
import { prisma } from '../db';
import { env } from '../env';
import { AppError, paramId, uid } from '../lib/http';
import { sq } from '@kopeja/shared';

export const qrRouter = Router();

/** The QR code opens the animal's profile at APP_URL (the user still has to log in). */
async function render(url: string, req: { query: Record<string, unknown> }, res: import('express').Response, filename: string) {
  const size = Math.min(1200, Math.max(120, Number(req.query.size) || 360));
  const download = req.query.download === '1';
  if (req.query.format === 'svg') {
    const svg = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
    res.setHeader('Content-Type', 'image/svg+xml');
    if (download) res.setHeader('Content-Disposition', `attachment; filename="${filename}.svg"`);
    return res.send(svg);
  }
  const png = await QRCode.toBuffer(url, { type: 'png', width: size, margin: 1, errorCorrectionLevel: 'M' });
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'private, max-age=300');
  if (download) res.setHeader('Content-Disposition', `attachment; filename="${filename}.png"`);
  res.send(png);
}

qrRouter.get('/cow/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const cow = await prisma.cow.findFirst({ where: { id, userId }, select: { earTag: true } });
  if (!cow) throw new AppError(404, sq.errors.cows.notFound);
  await render(`${env.appUrl}/lopet/${id}`, req, res, `qr-${cow.earTag.replace(/[^\w-]+/g, '_')}`);
});

qrRouter.get('/flock/:id', async (req, res) => {
  const userId = uid(req);
  const id = paramId(req);
  const flock = await prisma.flock.findFirst({ where: { id, userId }, select: { name: true } });
  if (!flock) throw new AppError(404, sq.errors.flocks.notFound);
  await render(`${env.appUrl}/pulat/${id}`, req, res, `qr-tufa-${id}`);
});

export function appConfig(): AppConfigDTO {
  let local = false;
  try {
    const h = new URL(env.appUrl).hostname;
    local = h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]';
  } catch {
    local = true;
  }
  return { appUrl: env.appUrl, tunnelUrl: env.tunnelUrl, qrPointsToLocalhost: local };
}
