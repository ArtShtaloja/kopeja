import { existsSync } from 'node:fs';
import { Router } from 'express';
import { ZipArchive } from 'archiver';
import { todayIso } from '@kopeja/shared';
import { uid } from '../lib/http';
import { exportUserData, userUploadDir } from '../lib/backup';

export const backupRouter = Router();

/**
 * "Shkarko kopjen rezervë": one ZIP with all data (data.json) and every uploaded file.
 * Restore it with `npm run restore <file.zip>` (it replaces the current data).
 */
backupRouter.get('/download', async (req, res) => {
  const userId = uid(req);
  const data = await exportUserData(userId);
  const name = `kopeja-kopje-rezerve-${todayIso()}.zip`;
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.setHeader('Cache-Control', 'private, no-store');

  const archive = new ZipArchive({ zlib: { level: 6 } });
  archive.on('error', (err: Error) => {
    console.error(err);
    res.destroy(err);
  });
  archive.pipe(res);
  archive.append(JSON.stringify(data), { name: 'data.json' });
  archive.append(
    'Kopeja backup. Restore with: npm run restore <this file>.zip (this REPLACES the current data of that account).\n',
    { name: 'README.txt' },
  );
  const dir = userUploadDir(userId);
  if (existsSync(dir)) archive.directory(dir, 'uploads');
  await archive.finalize();
});
