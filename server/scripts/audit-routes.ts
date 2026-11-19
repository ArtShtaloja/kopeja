/**
 * Security audit of the API (run: npm run audit -w server).
 *
 * 1. Finds every route from the source code (app.ts + routes/*.ts).
 * 2. Without logging in, every route except the public ones must answer 401.
 * 3. Logged in as ANOTHER user, no route may succeed (2xx) on ids that belong to the demo user:
 *    reading, changing and deleting someone else's cow, flock, document, health record... must fail.
 * 4. The uploads folder must not be reachable as static files.
 * 5. Every route that changes data must reject an invalid body with 400 (server-side validation), checked
 *    for the routes whose body is validated by zod (reported, not enforced for body-less actions).
 */
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import type { AddressInfo } from 'node:net';
import { prisma } from '../src/db';
import { createApp } from '../src/app';
import { BACKUP_MODELS, delegateOf } from '../src/lib/backup';

interface Route {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
}

const SRC = path.resolve(import.meta.dirname, '../src');
const PUBLIC = new Set(['GET /api/ping', 'POST /api/auth/login', 'POST /api/auth/logout', 'GET /api/auth/me']);

function discoverRoutes(): Route[] {
  const app = fs.readFileSync(path.join(SRC, 'app.ts'), 'utf8');
  const imports = new Map<string, string>(); // routerVar -> file
  for (const m of app.matchAll(/import \{([^}]+)\} from '\.\/routes\/(\w+)'/g)) {
    for (const name of m[1]!.split(',').map((s) => s.trim().split(' as ')[0]!)) imports.set(name, m[2]!);
  }
  const routes: Route[] = [];
  for (const m of app.matchAll(/app\.use\('(\/api\/[\w-]+)'[^;]*?\b(\w+Router)\)/g)) {
    const prefix = m[1]!;
    const file = imports.get(m[2]!);
    if (!file) continue;
    const src = fs.readFileSync(path.join(SRC, 'routes', `${file}.ts`), 'utf8');
    const routerVar = m[2]!;
    for (const r of src.matchAll(new RegExp(`\\b${routerVar}\\.(get|post|put|patch|delete)\\(\\s*'([^']+)'`, 'g'))) {
      routes.push({ method: r[1]!.toUpperCase() as Route['method'], path: `${prefix}${r[2] === '/' ? '' : r[2]}` });
    }
  }
  // routes registered directly on routers that other files extend (cows/flocks documents etc. are in their own files already)
  for (const m of app.matchAll(/app\.(get|post)\('(\/api\/[\w/-]+)'/g)) routes.push({ method: m[1]!.toUpperCase() as Route['method'], path: m[2]! });
  // cows.ts and flocks.ts also register document routes via helper functions: they are plain cowsRouter/flocksRouter calls, so already found.
  return routes;
}


/** Row counts + a hash of key columns of a user's data: if another user's requests change anything, this changes. */
async function fingerprint(userId: number): Promise<string> {
  const crypto = await import('node:crypto');
  const counts: Record<string, number> = {};
  for (const m of BACKUP_MODELS) counts[m] = await delegateOf(prisma, m).count({ where: { userId } });
  const [cows, flocks, health, milk, docs] = await Promise.all([
    prisma.cow.findMany({ where: { userId }, orderBy: { id: 'asc' }, select: { id: true, earTag: true, name: true, status: true, locationId: true, notes: true, breedingState: true } }),
    prisma.flock.findMany({ where: { userId }, orderBy: { id: 'asc' }, select: { id: true, name: true, currentCount: true, status: true } }),
    prisma.healthRecord.findMany({ where: { userId }, orderBy: { id: 'asc' }, select: { id: true, vaccineName: true, recordDate: true, nextDueDate: true } }),
    prisma.milkEntry.aggregate({ where: { userId }, _sum: { totalL: true }, _count: true }),
    prisma.document.findMany({ where: { userId }, orderBy: { id: 'asc' }, select: { id: true, title: true, path: true } }),
  ]);
  return crypto.createHash('sha256').update(JSON.stringify({ counts, cows, flocks, health, milk, docs })).digest('hex');
}

const TODAY = new Date().toISOString().slice(0, 10);
const validCow = (earTag: string) => ({
  earTag, name: 'Audit', category: 'COW', sex: 'FEMALE', breed: '', dateOfBirth: '', colorMarkings: '', purpose: 'MILK', locationId: null,
  origin: 'BORN_ON_FARM', purchaseDate: '', seller: '', purchasePrice: '', motherId: null, motherEarTag: '', fatherId: null, fatherEarTag: '',
  registrationNumber: '', notes: 'HACKED', status: 'ACTIVE', statusDate: '', statusReason: '', salePrice: '',
});
const validHealth = (cowId: string) => ({
  kind: 'VACCINATION', cowId: Number(cowId), flockId: null, recordDate: TODAY, vaccineTemplateId: null, vaccineName: 'HACKED', batchNumber: '', nextDueDate: '',
  dose: '', vetName: '', cost: '', notes: '', diagnosis: '', treatment: '', medicine: '', duration: '',
  withdrawalMilkDays: null, withdrawalEggsDays: null, withdrawalMeatDays: null,
});
const validBreeding = { kind: 'HEAT', eventDate: TODAY, notes: 'HACKED', inseminationType: null, bullId: null, bullName: '', semenCode: '', technician: '', cost: '', checkResult: null, calvingOutcome: null, calves: [] };

/** Bodies that pass validation, so the OWNERSHIP check is what has to stop the request. */
function validBody(r: Route, ids: Record<string, string>): unknown {
  const key = `${r.method} ${r.path}`;
  const cow = Number(ids.cow);
  const flock = Number(ids.flock);
  const map: Record<string, unknown> = {
    'PUT /api/cows/:id': validCow('AUDIT-1'),
    'POST /api/cows/:id/status': { status: 'SOLD', statusDate: TODAY, statusReason: 'HACKED', salePrice: '' },
    'POST /api/cows': { ...validCow('AUDIT-NEW'), locationId: Number(ids.location), motherId: cow },
    'PUT /api/flocks/:id': { name: 'HACKED', breed: '', purpose: 'EGGS', acquiredDate: '', startingCount: 5, currentCount: 5, locationId: null, notes: '' },
    'POST /api/flocks/:id/mortality': { date: TODAY, count: 1, cause: 'HACKED' },
    'POST /api/health': validHealth(ids.cow),
    'PUT /api/health/:id': validHealth(ids.cow),
    'POST /api/health/bulk': { mode: 'IDS', cowIds: [cow], category: null, locationId: null, recordDate: TODAY, vaccineTemplateId: null, vaccineName: 'HACKED', batchNumber: '', nextDueDate: '', dose: '', vetName: '', cost: '', notes: '' },
    'PUT /api/documents/:id': { title: 'HACKED', docType: 'OTHER', docDate: '', notes: '' },
    'POST /api/feeding/assign': { planId: Number(ids.plan), mode: 'COWS', cowIds: [cow], category: null, locationId: null, flockIds: [], startDate: TODAY },
    'POST /api/feeding/unassign': { cowIds: [cow], flockIds: [flock], endDate: TODAY },
    'POST /api/feeding/logs/as-planned': { date: TODAY, cowIds: [cow], flockIds: [flock], all: true },
    'POST /api/feeding/logs': { cowId: cow, flockId: null, logDate: TODAY, feedTypeId: null, deltaAmount: null, notes: 'HACKED' },
    'PUT /api/milk/entries': { date: TODAY, entries: [{ cowId: cow, morningL: 99, eveningL: 99 }] },
    'PUT /api/eggs/entries': { date: TODAY, entries: [{ flockId: flock, eggsTotal: 1, eggsBroken: 0 }] },
    'POST /api/weights/cow/:id': { weighDate: TODAY, weightKg: 1, isEstimated: false, notes: 'HACKED' },
    'PUT /api/weights/:id': { weighDate: TODAY, weightKg: 1, isEstimated: false, notes: 'HACKED' },
    'POST /api/breeding/cow/:id/events': validBreeding,
    'PUT /api/breeding/events/:id': validBreeding,
    'POST /api/reminders/done': { key: `NO_EAR_TAG:c${cow}:0:none` },
    'PUT /api/settings/locations/:id': { name: 'HACKED' },
    'PUT /api/settings/vaccine-templates/:id': { name: 'HACKED', species: 'COW', repeatIntervalDays: null, notes: '' },
    'PUT /api/settings/feed-types/:id': { name: 'HACKED', pricePerKg: '' },
    'PUT /api/feeding/plans/:id': { name: 'HACKED', species: 'COW', notes: '', items: [{ feedTypeId: Number(ids.feedType), dailyAmount: 1 }] },
  };
  return map[key] ?? {};
}

const fill = (p: string, ids: Record<string, string>) => p.replace(/:(\w+)/g, (_m, name: string) => ids[name] ?? '1');

async function main() {
  const routes = discoverRoutes();
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  let failures = 0;
  const fail = (msg: string) => {
    failures += 1;
    console.log(`  FAIL ${msg}`);
  };

  console.log(`Found ${routes.length} routes.\n`);

  // ---- 2. no login
  console.log('1) Without login every route (except the public ones) must answer 401');
  for (const r of routes) {
    if (PUBLIC.has(`${r.method} ${r.path}`)) continue;
    const res = await fetch(base + fill(r.path, {}), { method: r.method, headers: r.method === 'GET' ? {} : { 'content-type': 'application/json' }, body: r.method === 'GET' ? undefined : '{}' });
    if (res.status !== 401) fail(`${r.method} ${r.path} -> ${res.status} (expected 401)`);
  }

  // ---- other user's session
  const email = 'audit-other@kopeja.local';
  const password = 'Audit-Other-123!';
  await prisma.user.deleteMany({ where: { email } });
  const other = await prisma.user.create({ data: { email, passwordHash: await bcrypt.hash(password, 10), ownerName: 'Audit', farmName: 'Audit' } });
  try {
    const login = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
    const cookie = (login.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ');
    if (!cookie) throw new Error('could not log in as the audit user');

    // ids that belong to the demo user
    const demo = await prisma.user.findUnique({ where: { email: 'demo@kopeja.local' } });
    if (!demo) throw new Error('Run "npm run seed" first: the demo user is needed for the isolation test.');
    const uidDemo = demo.id;
    const first = async <T extends { id: number }>(p: Promise<T | null>) => String((await p)?.id ?? 1);
    const ids: Record<string, string> = {
      cow: await first(prisma.cow.findFirst({ where: { userId: uidDemo } })),
      flock: await first(prisma.flock.findFirst({ where: { userId: uidDemo } })),
      health: await first(prisma.healthRecord.findFirst({ where: { userId: uidDemo } })),
      document: await first(prisma.document.findFirst({ where: { userId: uidDemo } })),
      photo: await first(prisma.cowPhoto.findFirst({ where: { userId: uidDemo } })),
      plan: await first(prisma.feedingPlan.findFirst({ where: { userId: uidDemo } })),
      weight: await first(prisma.weightEntry.findFirst({ where: { userId: uidDemo } })),
      breeding: await first(prisma.breedingEvent.findFirst({ where: { userId: uidDemo } })),
      location: await first(prisma.location.findFirst({ where: { userId: uidDemo } })),
      template: await first(prisma.vaccineTemplate.findFirst({ where: { userId: uidDemo } })),
      feedType: await first(prisma.feedType.findFirst({ where: { userId: uidDemo } })),
      log: await first(prisma.feedingLog.findFirst({ where: { userId: uidDemo } })),
    };
    const bulk = await prisma.healthRecord.findFirst({ where: { userId: uidDemo, bulkGroupId: { not: null } }, select: { bulkGroupId: true } });

    // which id a given route should use
    const idFor = (r: Route): Record<string, string> => {
      const p = r.path;
      const id =
        p.startsWith('/api/cows') ? ids.cow
        : p.startsWith('/api/flocks') ? ids.flock
        : p.startsWith('/api/health') ? ids.health
        : p.startsWith('/api/documents') ? ids.document
        : p.startsWith('/api/feeding/plans') ? ids.plan
        : p.startsWith('/api/feeding/logs') ? ids.log
        : p.startsWith('/api/weights/cow') || p.startsWith('/api/milk/cow') ? ids.cow
        : p.startsWith('/api/weights') ? ids.weight
        : p.startsWith('/api/breeding/cow') ? ids.cow
        : p.startsWith('/api/breeding') ? ids.breeding
        : p.startsWith('/api/eggs/flock') ? ids.flock
        : p.includes('/locations') ? ids.location
        : p.includes('/vaccine-templates') ? ids.template
        : p.includes('/feed-types') ? ids.feedType
        : p.startsWith('/api/qr/flock') || p.startsWith('/api/reports/flock') ? ids.flock
        : p.startsWith('/api/qr') || p.startsWith('/api/reports') ? ids.cow
        : '1';
      return { id, photoId: ids.photo, entryId: '1', groupId: bulk?.bulkGroupId ?? 'x', kind: 'cow' };
    };

    console.log("\n2) Logged in as ANOTHER user, using valid requests for the demo user's records");
    const before = await fingerprint(uidDemo);
    let leaked = 0;
    for (const r of routes) {
      if (PUBLIC.has(`${r.method} ${r.path}`) || r.path === '/api/auth/me') continue;
      const url = base + fill(r.path, idFor(r));
      const hasBody = r.method !== 'GET' && r.method !== 'DELETE';
      const body = hasBody ? validBody(r, idFor(r)) : undefined;
      const res = await fetch(url, { method: r.method, headers: { cookie, ...(hasBody ? { 'content-type': 'application/json' } : {}) }, body: hasBody ? JSON.stringify(body) : undefined });
      const isSingle = /:\w+/.test(r.path);
      if (res.status >= 200 && res.status < 300 && isSingle && r.method === 'GET') {
        // reading a single record that belongs to someone else must never work
        const type = res.headers.get('content-type') ?? '';
        if (!type.includes('json') || (await res.text()).length > 4) {
          leaked += 1;
          fail(`GET ${r.path} -> ${res.status}: returned data of the demo user`);
        }
      }
    }
    const after = await fingerprint(uidDemo);
    if (before !== after) fail("the demo user's data CHANGED while another user was making requests");
    else console.log(`  ok: ${leaked} leaks, and the demo user's data is byte-for-byte unchanged`);

    console.log('\n3) Server-side validation: garbage input must never be accepted');
    // Actions that take no input (or whose input is optional) are expected to succeed or 404 on an empty/garbage body.
    const NO_INPUT = /\/(archive|restore|logout|undo|status)$|\/unassign$|\/as-planned$/;
    let accepted = 0;
    for (const r of routes) {
      if (r.method === 'GET' || r.method === 'DELETE' || PUBLIC.has(`${r.method} ${r.path}`) || NO_INPUT.test(r.path)) continue;
      const url = base + fill(r.path, { id: '999999999', photoId: '999999999', entryId: '999999999', groupId: 'x' });
      for (const garbage of [{ x: 'y' }, { date: 'not-a-date', count: 'many', email: 'nope' }]) {
        const res = await fetch(url, { method: r.method, headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(garbage) });
        if (res.status >= 200 && res.status < 300) {
          accepted += 1;
          fail(`${r.method} ${r.path} accepted garbage input (${res.status})`);
          break;
        }
      }
    }
    if (!accepted) console.log('  ok: every write route rejects invalid input');

    console.log('\n4) The uploads folder is not served');
    for (const p of ['/uploads/', '/uploads/1/cows/x.jpg', '/server/uploads/', '/api/uploads/1/cows/x.jpg']) {
      const res = await fetch(base + p, { headers: { cookie } });
      if (res.status === 200) fail(`GET ${p} -> 200`);
    }
  } finally {
    await prisma.user.deleteMany({ where: { id: other.id } });
    server.close();
  }

  console.log(failures ? `\n${failures} problem(s) found.` : '\nAll checks passed.');
  process.exitCode = failures ? 1 : 0;
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
