import fs from 'node:fs/promises';
import path from 'node:path';
import { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { uploadRoot } from '../env';

export const BACKUP_VERSION = 1;

/**
 * Every table that belongs to a user, in an order where parents come before children.
 * (Restore switches foreign key checks off anyway, because cows and breeding events point at themselves.)
 */
export const BACKUP_MODELS = [
  'location',
  'customBreed',
  'vaccineTemplate',
  'feedType',
  'feedingPlan',
  'cow',
  'flock',
  'cowPhoto',
  'cowEvent',
  'flockEvent',
  'flockMortality',
  'healthRecord',
  'document',
  'feedingPlanItem',
  'feedingAssignment',
  'feedingLog',
  'milkEntry',
  'milkFarmTotal',
  'eggEntry',
  'weightEntry',
  'breedingEvent',
  'calf',
  'reminderState',
] as const;
export type BackupModel = (typeof BACKUP_MODELS)[number];

export interface BackupFile {
  version: number;
  createdAt: string;
  userId: number;
  user: { email: string; ownerName: string; farmName: string };
  tables: Record<string, Record<string, unknown>[]>;
}

// Prisma delegates are looked up by name, so they are typed loosely here.
type Delegate = {
  findMany(args: { where: { userId: number } }): Promise<Record<string, unknown>[]>;
  createMany(args: { data: Record<string, unknown>[] }): Promise<unknown>;
  deleteMany(args: { where: { userId: number } }): Promise<unknown>;
  count(args: { where: { userId: number } }): Promise<number>;
};
export const delegateOf = (db: unknown, model: BackupModel): Delegate => (db as Record<string, Delegate>)[model]!;

export async function exportUserData(userId: number): Promise<BackupFile> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const tables: BackupFile['tables'] = {};
  for (const m of BACKUP_MODELS) tables[m] = await delegateOf(prisma, m).findMany({ where: { userId } });
  return {
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    userId,
    user: { email: user.email, ownerName: user.ownerName, farmName: user.farmName },
    tables,
  };
}

/** Field names of DateTime columns per model (JSON turns dates into text; restore turns them back). */
export function dateFields(model: BackupModel): string[] {
  const name = model.charAt(0).toUpperCase() + model.slice(1);
  return Prisma.dmmf.datamodel.models.find((m) => m.name === name)?.fields.filter((f) => f.type === 'DateTime').map((f) => f.name) ?? [];
}

export function userUploadDir(userId: number): string {
  return path.join(uploadRoot, String(userId));
}

export async function listUploadFiles(userId: number): Promise<number> {
  let n = 0;
  const walk = async (dir: string): Promise<void> => {
    let entries: import('node:fs').Dirent[] = [];
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.isDirectory()) await walk(path.join(dir, e.name));
      else n += 1;
    }
  };
  await walk(userUploadDir(userId));
  return n;
}
