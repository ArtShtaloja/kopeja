/**
 * Restores a backup ZIP made with "Shkarko kopjen rezervë" (Cilësimet).
 *
 *   npm run restore path/to/backup.zip
 *   npm run restore path/to/backup.zip -- --email owner@example.com --yes
 *
 * WARNING: this REPLACES all current data of the account (animals, health records, milk, eggs, feeding,
 * breeding, documents and uploaded files) with the contents of the backup.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import yauzl from 'yauzl';
import { prisma } from '../src/db';
import { uploadRoot } from '../src/env';
import {
  BACKUP_MODELS,
  BACKUP_VERSION,
  dateFields,
  delegateOf,
  type BackupFile,
  type BackupModel,
} from '../src/lib/backup';
import { ask, parseArgs } from './prompt';

function openZip(file: string): Promise<yauzl.ZipFile> {
  return new Promise((resolve, reject) => {
    yauzl.open(file, { lazyEntries: true, autoClose: false }, (err, zip) => (err || !zip ? reject(err ?? new Error('Could not open the ZIP file.')) : resolve(zip)));
  });
}

function streamOf(zip: yauzl.ZipFile, entry: yauzl.Entry): Promise<NodeJS.ReadableStream> {
  return new Promise((resolve, reject) => zip.openReadStream(entry, (err, s) => (err || !s ? reject(err ?? new Error('Could not read the ZIP entry.')) : resolve(s))));
}

async function readBackupJson(file: string): Promise<BackupFile> {
  const zip = await openZip(file);
  try {
    return await new Promise<BackupFile>((resolve, reject) => {
      let found = false;
      zip.on('entry', async (entry: yauzl.Entry) => {
        if (entry.fileName !== 'data.json') return zip.readEntry();
        found = true;
        try {
          const chunks: Buffer[] = [];
          for await (const c of await streamOf(zip, entry)) chunks.push(Buffer.from(c as Buffer));
          resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')) as BackupFile);
        } catch (e) {
          reject(e);
        }
      });
      zip.on('end', () => !found && reject(new Error('This ZIP does not contain data.json. It is not a Kopeja backup.')));
      zip.on('error', reject);
      zip.readEntry();
    });
  } finally {
    zip.close();
  }
}

/** Extracts `uploads/...` entries into uploads/<userId>/... (never outside that folder). */
async function extractUploads(file: string, userId: number): Promise<number> {
  const root = path.join(uploadRoot, String(userId));
  await fsp.rm(root, { recursive: true, force: true });
  await fsp.mkdir(root, { recursive: true });
  const zip = await openZip(file);
  let count = 0;
  try {
    await new Promise<void>((resolve, reject) => {
      zip.on('entry', async (entry: yauzl.Entry) => {
        try {
          if (!entry.fileName.startsWith('uploads/') || entry.fileName.endsWith('/')) return zip.readEntry();
          const target = path.resolve(root, entry.fileName.slice('uploads/'.length));
          if (!target.startsWith(root + path.sep)) return zip.readEntry(); // ignore anything that tries to escape
          await fsp.mkdir(path.dirname(target), { recursive: true });
          const read = await streamOf(zip, entry);
          await new Promise<void>((res, rej) => {
            const out = fs.createWriteStream(target);
            read.pipe(out);
            out.on('finish', () => res());
            out.on('error', rej);
            read.on('error', rej);
          });
          count += 1;
          zip.readEntry();
        } catch (e) {
          reject(e);
        }
      });
      zip.on('end', () => resolve());
      zip.on('error', reject);
      zip.readEntry();
    });
  } finally {
    zip.close();
  }
  return count;
}

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--') && a.toLowerCase().endsWith('.zip'));
  const opts = parseArgs(args.filter((a) => a.startsWith('--') || !a.toLowerCase().endsWith('.zip')));
  if (!file) fail('Usage: npm run restore path/to/backup.zip [-- --email owner@example.com] [--yes]');
  if (!fs.existsSync(file)) fail(`File not found: ${file}`);

  const backup = await readBackupJson(file);
  if (backup.version !== BACKUP_VERSION) fail(`Unsupported backup version ${backup.version} (this app reads version ${BACKUP_VERSION}).`);

  const email = (opts.email ?? backup.user.email).toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });

  console.log(`\nBackup made on ${backup.createdAt} for ${backup.user.email} (${backup.user.farmName || 'no farm name'}).`);
  for (const m of BACKUP_MODELS) {
    const n = backup.tables[m]?.length ?? 0;
    if (n) console.log(`  ${m.padEnd(18)} ${n}`);
  }
  console.log('\n*** WARNING ***');
  console.log(`This will REPLACE all current data of ${email} (animals, health records, milk, eggs, feeding, breeding,`);
  console.log('documents and uploaded files) with the contents of this backup. The current data cannot be recovered afterwards.');
  if (!existing) console.log(`No user ${email} exists yet: it will be created (set its password afterwards with "npm run reset-password").`);

  if (opts.yes !== 'true') {
    const answer = await ask('\nType REPLACE to continue, anything else cancels: ');
    if (answer !== 'REPLACE') {
      console.log('Cancelled. Nothing was changed.');
      return;
    }
  }

  const user =
    existing ??
    (await prisma.user.create({
      data: { email, passwordHash: await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 12), ownerName: backup.user.ownerName, farmName: backup.user.farmName },
    }));
  const userId = user.id;
  const oldPrefix = `${backup.userId}/`;
  const newPrefix = `${userId}/`;
  const remapPath = (v: unknown) => (typeof v === 'string' && v.startsWith(oldPrefix) ? newPrefix + v.slice(oldPrefix.length) : v);

  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=0');
        try {
          for (const m of [...BACKUP_MODELS].reverse()) await delegateOf(tx, m).deleteMany({ where: { userId } });
          for (const m of BACKUP_MODELS as readonly BackupModel[]) {
            const rows = backup.tables[m] ?? [];
            const dates = dateFields(m);
            const data = rows.map((r) => {
              const row: Record<string, unknown> = { ...r, userId };
              for (const f of dates) if (typeof row[f] === 'string') row[f] = new Date(row[f] as string);
              for (const f of ['path', 'thumbPath', 'photoPath']) if (f in row) row[f] = remapPath(row[f]);
              return row;
            });
            for (let i = 0; i < data.length; i += 1000) await delegateOf(tx, m).createMany({ data: data.slice(i, i + 1000) });
          }
        } finally {
          await tx.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS=1');
        }
        await tx.user.update({ where: { id: userId }, data: { ownerName: backup.user.ownerName, farmName: backup.user.farmName } });
      },
      { timeout: 15 * 60 * 1000, maxWait: 60_000 },
    );
  } catch (err) {
    console.error('\nThe restore FAILED and nothing was changed.');
    if (String((err as Error).message).includes('Unique constraint')) {
      console.error('Some ids from the backup are already used by another account in this database. Restore into the database the backup was made from, or an empty one.');
    }
    throw err;
  }

  const files = await extractUploads(file, userId);
  console.log(`\nRestore finished for ${email}: ${BACKUP_MODELS.reduce((s, m) => s + (backup.tables[m]?.length ?? 0), 0)} records and ${files} files.\n`);
}

function fail(message: string): never {
  console.error(`\nError: ${message}\n`);
  process.exit(1);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
