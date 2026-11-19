/**
 * Demo data: ~30 cows (26 active + 4 archived), 3 flocks, stalls, custom breeds and a few photos.
 *
 *   npm run seed                      -> (re)creates the demo user demo@kopeja.local and its data
 *   npm run seed -- --email me@x.com --reset   -> wipes and refills an existing user's animals
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';
import type { AnimalStatus, CowCategory, CowPurpose, Prisma, Sex } from '@prisma/client';
import { prisma } from '../src/db';
import { uploadRoot } from '../src/env';
import { storeImage } from '../src/lib/files';
import { parseArgs } from '../scripts/prompt';
import { seedHealth } from './seed-parts/health';
import { seedProduction } from './seed-parts/production';
import { seedBreeding } from './seed-parts/breeding';
import { seedLarge } from './seed-parts/large';
import type { SeedCtx } from './seed-parts/util';
import { dateOf } from './seed-parts/util';

const DEMO_EMAIL = 'demo@kopeja.local';
const DEMO_PASSWORD = 'Demo12345!';

const daysAgo = (n: number): Date => dateOf(-n);

// ----------------------------------------------------------------- placeholder pictures

type Look = { body: string; patch: string | null; face: string };
const LOOKS: Record<string, Look> = {
  'Holstein-Friesian': { body: '#f4f2ec', patch: '#26231f', face: '#f4f2ec' },
  Simental: { body: '#c98a4b', patch: null, face: '#f7f1e6' },
  Montbéliarde: { body: '#b4552f', patch: null, face: '#f7f1e6' },
  'Brown Swiss': { body: '#8b786a', patch: null, face: '#8b786a' },
  Busha: { body: '#4b3c33', patch: '#2d241f', face: '#4b3c33' },
  Limousin: { body: '#c27a3c', patch: null, face: '#c27a3c' },
};

function cowSvg(breed: string, variant: number): string {
  const look = LOOKS[breed] ?? LOOKS.Simental!;
  const sky = variant % 2 ? ['#d8ead6', '#f3f0dc'] : ['#cfe3f1', '#eef4e2'];
  const patches = look.patch
    ? `<g clip-path="url(#b)" fill="${look.patch}">
         <ellipse cx="${380 + variant * 20}" cy="380" rx="80" ry="62"/>
         <ellipse cx="560" cy="470" rx="90" ry="55"/>
         <ellipse cx="680" cy="370" rx="60" ry="48"/>
       </g>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="750" viewBox="0 0 1000 750">
  <defs>
    <linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
    <clipPath id="b"><ellipse cx="500" cy="420" rx="250" ry="130"/></clipPath>
  </defs>
  <rect width="1000" height="750" fill="url(#s)"/>
  <rect y="480" width="1000" height="270" fill="#86ab62"/>
  <rect y="480" width="1000" height="26" fill="#9bbd75"/>
  <ellipse cx="500" cy="655" rx="300" ry="26" fill="#2d3a1f" opacity="0.22"/>
  <g fill="${look.body}">
    <rect x="300" y="470" width="38" height="175" rx="14"/><rect x="372" y="480" width="38" height="165" rx="14"/>
    <rect x="610" y="480" width="38" height="165" rx="14"/><rect x="684" y="470" width="38" height="175" rx="14"/>
  </g>
  <g fill="#2a211c"><rect x="298" y="625" width="42" height="22" rx="8"/><rect x="370" y="625" width="42" height="22" rx="8"/><rect x="608" y="625" width="42" height="22" rx="8"/><rect x="682" y="625" width="42" height="22" rx="8"/></g>
  <path d="M255 380 C 215 400, 205 470, 225 540" stroke="${look.body}" stroke-width="16" fill="none" stroke-linecap="round"/>
  <ellipse cx="230" cy="548" rx="16" ry="26" fill="${look.patch ?? '#2a211c'}"/>
  <ellipse cx="500" cy="420" rx="250" ry="130" fill="${look.body}"/>
  ${patches}
  <ellipse cx="500" cy="520" rx="70" ry="30" fill="#e9b7a6" opacity="0.8"/>
  <ellipse cx="795" cy="335" rx="100" ry="78" fill="${look.body}" transform="rotate(-12 795 335)"/>
  <ellipse cx="820" cy="318" rx="52" ry="62" fill="${look.face}" opacity="0.95" transform="rotate(-12 820 318)"/>
  <ellipse cx="858" cy="388" rx="58" ry="40" fill="#e9b7a6" transform="rotate(-12 858 388)"/>
  <circle cx="842" cy="394" r="6" fill="#7a4b44"/><circle cx="878" cy="386" r="6" fill="#7a4b44"/>
  <ellipse cx="780" cy="288" rx="13" ry="30" fill="${look.body}" transform="rotate(35 780 288)"/>
  <ellipse cx="740" cy="300" rx="34" ry="16" fill="${look.body}" transform="rotate(-28 740 300)"/>
  <ellipse cx="850" cy="268" rx="34" ry="16" fill="${look.body}" transform="rotate(35 850 268)"/>
  <circle cx="808" cy="318" r="9" fill="#1d1612"/><circle cx="811" cy="315" r="3" fill="#fff"/>
  <path d="M770 262 q-16 -34 -4 -52 M846 238 q10 -34 28 -42" stroke="#efe6cf" stroke-width="10" fill="none" stroke-linecap="round"/>
</svg>`;
}

function henSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="750" viewBox="0 0 1000 750">
  <rect width="1000" height="750" fill="#efe3c8"/>
  <rect y="520" width="1000" height="230" fill="#c9a77c"/>
  <ellipse cx="500" cy="610" rx="230" ry="24" fill="#4a3320" opacity="0.18"/>
  <path d="M300 420 C 280 330, 340 260, 440 260 C 560 260, 650 330, 660 430 C 665 520, 590 590, 480 590 C 380 590, 310 530, 300 420Z" fill="#b5532f"/>
  <path d="M640 380 C 700 330, 760 360, 770 420 C 775 470, 730 500, 690 480Z" fill="#9c4526"/>
  <circle cx="440" cy="250" r="86" fill="#b5532f"/>
  <path d="M400 180 q15 -50 40 -10 q18 -46 42 -2 q26 -30 32 18z" fill="#c4352b"/>
  <path d="M356 262 l-66 22 l62 22z" fill="#e8a735"/>
  <circle cx="410" cy="238" r="9" fill="#1d1612"/><circle cx="413" cy="235" r="3" fill="#fff"/>
  <path d="M382 300 q-10 48 14 52 q24 -4 14 -52z" fill="#c4352b"/>
  <g stroke="#e8a735" stroke-width="10" stroke-linecap="round"><path d="M430 590 v50 M410 640 h40 M520 590 v50 M500 640 h40"/></g>
</svg>`;
}

async function storeSvg(userId: number, folder: 'cows' | 'flocks', svg: string) {
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return storeImage(userId, folder, png);
}

// ----------------------------------------------------------------- demo definitions

interface CowSpec {
  tag: string;
  /** The tag is a generated placeholder (PËRK-0001) because the calf has no real ear tag yet. */
  tempTag?: boolean;
  name: string;
  category: CowCategory;
  sex: Sex;
  breed: string;
  ageDays: number;
  purpose: CowPurpose;
  location: string;
  color: string;
  mother?: string;
  father?: string; // name of a bull on the farm
  fatherTag?: string; // external bull
  bought?: { daysAgo: number; seller: string; price: number };
  reg?: string;
  notes?: string;
  photos?: number;
  status?: AnimalStatus;
  statusDaysAgo?: number;
  statusReason?: string;
  salePrice?: number;
}

const Y = 365;
const SPECS: CowSpec[] = [
  // bulls
  { tag: 'XK-10420001', name: 'Kreshniku', category: 'BULL', sex: 'MALE', breed: 'Simental', ageDays: 4 * Y + 40, purpose: 'MEAT', location: 'Kullota e jashtme', color: 'Kafe e çelët me të bardhë', bought: { daysAgo: 3 * Y, seller: 'Fermi Krasniqi, Pejë', price: 1800 }, reg: 'KS-SIM-20781', photos: 2, notes: 'Dem për mbarështim. Qetë por i fortë.' },
  { tag: 'XK-10420002', name: 'Luani', category: 'BULL', sex: 'MALE', breed: 'Limousin', ageDays: 2 * Y + 90, purpose: 'BOTH', location: 'Karantina', color: 'Kafe e kuqe', bought: { daysAgo: 400, seller: 'Agron Hoxha, Gjakovë', price: 1500 }, photos: 1 },
  // cows
  { tag: 'XK-10420003', name: 'Bardha', category: 'COW', sex: 'FEMALE', breed: 'Holstein-Friesian', ageDays: 6 * Y + 120, purpose: 'MILK', location: 'Stalla 1', color: 'E bardhë me njolla të zeza', reg: 'KS-HOL-11302', photos: 2, notes: 'Prodhim shumë i mirë qumështi. Pjelljen e radhës pritet në pranverë.' },
  { tag: 'XK-10420004', name: 'Lulja', category: 'COW', sex: 'FEMALE', breed: 'Holstein-Friesian', ageDays: 5 * Y + 200, purpose: 'MILK', location: 'Stalla 1', color: 'E zezë me njolla të bardha', photos: 1 },
  { tag: 'XK-10420005', name: 'Zana', category: 'COW', sex: 'FEMALE', breed: 'Simental', ageDays: 7 * Y + 15, purpose: 'BOTH', location: 'Stalla 1', color: 'Kafe e çelët, fytyrë e bardhë', reg: 'KS-SIM-10987', photos: 1 },
  { tag: 'XK-10420006', name: 'Mira', category: 'COW', sex: 'FEMALE', breed: 'Montbéliarde', ageDays: 4 * Y + 300, purpose: 'MILK', location: 'Stalla 1', color: 'E kuqe me të bardhë', bought: { daysAgo: 2 * Y, seller: 'Ferma Berisha, Ferizaj', price: 1450 }, photos: 1 },
  { tag: 'XK-10420007', name: 'Rrezja', category: 'COW', sex: 'FEMALE', breed: 'Brown Swiss', ageDays: 8 * Y + 60, purpose: 'MILK', location: 'Stalla 1', color: 'Kafe gri', photos: 1 },
  { tag: 'XK-10420008', name: 'Hana', category: 'COW', sex: 'FEMALE', breed: 'Busha', ageDays: 9 * Y + 10, purpose: 'BOTH', location: 'Stalla 1', color: 'E zezë', notes: 'Lopë e vjetër, e fortë, ushqehet pak.' },
  { tag: 'XK-10420009', name: 'Shpresa', category: 'COW', sex: 'FEMALE', breed: 'Simental', ageDays: 3 * Y + 220, purpose: 'BOTH', location: 'Stalla 2', color: 'Kafe e çelët me të bardhë' },
  { tag: 'XK-10420010', name: 'Pepa', category: 'COW', sex: 'FEMALE', breed: 'Holstein-Friesian', ageDays: 4 * Y + 15, purpose: 'MILK', location: 'Stalla 2', color: 'E bardhë me njolla të zeza', bought: { daysAgo: 3 * Y + 50, seller: 'Ferma Gashi, Mitrovicë', price: 1600 } },
  { tag: 'XK-10420011', name: 'Vjosa', category: 'COW', sex: 'FEMALE', breed: 'Montbéliarde', ageDays: 5 * Y + 5, purpose: 'MILK', location: 'Stalla 2', color: 'E kuqe me të bardhë', reg: 'KS-MON-30441' },
  { tag: 'XK-10420012', name: 'Dardana', category: 'COW', sex: 'FEMALE', breed: 'Simental', ageDays: 6 * Y + 90, purpose: 'BOTH', location: 'Stalla 2', color: 'Kafe e çelët' },
  { tag: 'XK-10420013', name: 'Flutura', category: 'COW', sex: 'FEMALE', breed: 'Brown Swiss', ageDays: 3 * Y + 30, purpose: 'MILK', location: 'Stalla 2', color: 'Kafe gri', photos: 1 },
  { tag: 'XK-10420014', name: 'Ema', category: 'COW', sex: 'FEMALE', breed: 'Holstein-Friesian', ageDays: 2 * Y + 280, purpose: 'MILK', location: 'Stalla 2', color: 'E zezë me njolla të bardha' },
  { tag: 'XK-10420015', name: 'Nora', category: 'COW', sex: 'FEMALE', breed: 'Busha', ageDays: 4 * Y + 200, purpose: 'BOTH', location: 'Stalla 2', color: 'Kafe e errët' },
  { tag: 'XK-10420016', name: 'Blerina', category: 'COW', sex: 'FEMALE', breed: 'Simental', ageDays: 5 * Y + 100, purpose: 'MILK', location: 'Stalla 1', color: 'Kafe e çelët', status: 'SOLD', statusDaysAgo: 40, statusReason: 'Shitur te blegtori Krasniqi', salePrice: 1350 },
  { tag: 'XK-10420017', name: 'Rozafa', category: 'COW', sex: 'FEMALE', breed: 'Busha', ageDays: 10 * Y + 30, purpose: 'BOTH', location: 'Stalla 1', color: 'E zezë', status: 'DEAD', statusDaysAgo: 75, statusReason: 'Sëmundje (mastit i rëndë)' },
  // heifers
  { tag: 'XK-10420018', name: 'Era', category: 'HEIFER', sex: 'FEMALE', breed: 'Holstein-Friesian', ageDays: Y + 200, purpose: 'MILK', location: 'Stalla 2', color: 'E bardhë me njolla të zeza', mother: 'Bardha', fatherTag: 'XK-99310117', photos: 1 },
  { tag: 'XK-10420019', name: 'Besa', category: 'HEIFER', sex: 'FEMALE', breed: 'Simental', ageDays: Y + 120, purpose: 'BOTH', location: 'Kullota e jashtme', color: 'Kafe e çelët me të bardhë', mother: 'Zana', father: 'Kreshniku' },
  { tag: 'XK-10420020', name: 'Drita', category: 'HEIFER', sex: 'FEMALE', breed: 'Brown Swiss', ageDays: 2 * Y - 20, purpose: 'MILK', location: 'Stalla 2', color: 'Kafe gri', mother: 'Rrezja', fatherTag: 'XK-99310205' },
  { tag: 'XK-10420021', name: 'Kuqja', category: 'HEIFER', sex: 'FEMALE', breed: 'Montbéliarde', ageDays: Y + 40, purpose: 'MILK', location: 'Kullota e jashtme', color: 'E kuqe', mother: 'Mira' },
  { tag: 'XK-10420022', name: 'Era e Vogël', category: 'HEIFER', sex: 'FEMALE', breed: 'Busha', ageDays: Y + 10, purpose: 'BOTH', location: 'Kullota e jashtme', color: 'Kafe e errët', mother: 'Hana', father: 'Luani' },
  { tag: 'XK-10420023', name: 'Teuta', category: 'HEIFER', sex: 'FEMALE', breed: 'Simental', ageDays: Y + 300, purpose: 'BOTH', location: 'Stalla 2', color: 'Kafe e çelët', mother: 'Shpresa', status: 'SOLD', statusDaysAgo: 20, statusReason: 'Shitur për mbarështim', salePrice: 1100 },
  // calves
  { tag: 'XK-10420024', name: 'Lisi', category: 'CALF', sex: 'FEMALE', breed: 'Holstein-Friesian', ageDays: 95, purpose: 'MILK', location: 'Stalla e viçave', color: 'E bardhë me njolla të zeza', mother: 'Lulja', fatherTag: 'XK-99310117', photos: 1 },
  { tag: 'XK-10420025', name: 'Tigri', category: 'CALF', sex: 'MALE', breed: 'Simental', ageDays: 60, purpose: 'MEAT', location: 'Stalla e viçave', color: 'Kafe me vija', mother: 'Dardana', father: 'Kreshniku', photos: 1 },
  { tag: 'XK-10420026', name: 'Pika', category: 'CALF', sex: 'FEMALE', breed: 'Montbéliarde', ageDays: 32, purpose: 'MILK', location: 'Stalla e viçave', color: 'E kuqe me pika të bardha', mother: 'Vjosa' },
  { tag: 'XK-10420027', name: 'Kuqo', category: 'CALF', sex: 'MALE', breed: 'Brown Swiss', ageDays: 14, purpose: 'MEAT', location: 'Stalla e viçave', color: 'Kafe gri', mother: 'Flutura', notes: 'Lindur pa probleme. Pi mirë qumësht.' },
  { tag: 'PËRK-0001', tempTag: true, name: 'Bora', category: 'CALF', sex: 'FEMALE', breed: 'Holstein-Friesian', ageDays: 5, purpose: 'MILK', location: 'Stalla e viçave', color: 'E bardhë me njolla të zeza', mother: 'Ema', notes: 'Pjellë e parë e Emës.' },
  // archived bull
  { tag: 'XK-10420029', name: 'Zeusi', category: 'BULL', sex: 'MALE', breed: 'Simental', ageDays: 2 * Y + 10, purpose: 'MEAT', location: 'Kullota e jashtme', color: 'Kafe e çelët', status: 'SLAUGHTERED', statusDaysAgo: 100, statusReason: 'Therur për mish, festë familjare' },
  // one more active cow so we reach 30 total
  { tag: 'XK-10420030', name: 'Mimoza', category: 'COW', sex: 'FEMALE', breed: 'Simental', ageDays: 3 * Y + 10, purpose: 'BOTH', location: 'Stalla 2', color: 'Kafe e çelët me të bardhë' },
];

// ----------------------------------------------------------------- main

async function wipeUserData(userId: number) {
  await prisma.cow.deleteMany({ where: { userId } }); // photos + events cascade
  await prisma.flock.deleteMany({ where: { userId } }); // mortality cascades
  await prisma.location.deleteMany({ where: { userId } });
  await prisma.customBreed.deleteMany({ where: { userId } });
  await prisma.vaccineTemplate.deleteMany({ where: { userId } });
  await prisma.milkFarmTotal.deleteMany({ where: { userId } });
  await prisma.feedingPlan.deleteMany({ where: { userId } });
  await prisma.feedType.deleteMany({ where: { userId } });
  await fs.rm(path.join(uploadRoot, String(userId)), { recursive: true, force: true });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  // `npm run seed -- --large`: a separate account with ~1,500 cows for performance testing (the demo account is untouched)
  if (args.large === 'true') {
    const email = 'large@kopeja.local';
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: { email, passwordHash: await bcrypt.hash(DEMO_PASSWORD, 12), ownerName: 'Ferma e Madhe', farmName: 'Ferma e Madhe (test)' },
      });
    } else {
      await wipeUserData(user.id);
    }
    console.log('Creating the large test farm...');
    await seedLarge(user.id);
    console.log(`\nLarge test farm ready. Login: ${email}  /  ${DEMO_PASSWORD}\n`);
    return;
  }
  const email = (args.email ?? DEMO_EMAIL).toLowerCase();
  const isDemo = email === DEMO_EMAIL;

  let user = await prisma.user.findUnique({ where: { email } });
  if (user && !isDemo && args.reset !== 'true') {
    const count = await prisma.cow.count({ where: { userId: user.id } });
    if (count > 0) {
      console.error(`User ${email} already has animals. Run with --reset to wipe and refill them.`);
      process.exit(1);
    }
  }
  if (!user) {
    if (!isDemo) {
      console.error(`No user ${email}. Create one first with "npm run create-user".`);
      process.exit(1);
    }
    user = await prisma.user.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(DEMO_PASSWORD, 12),
        ownerName: 'Arben Berisha',
        farmName: 'Ferma Berisha',
      },
    });
  } else {
    await wipeUserData(user.id);
  }
  const userId = user.id;

  // stalls + coops
  const locationNames = ['Stalla 1', 'Stalla 2', 'Stalla e viçave', 'Kullota e jashtme', 'Karantina', 'Koteci 1', 'Koteci 2', 'Oborri'];
  await prisma.location.createMany({ data: locationNames.map((name) => ({ userId, name })) });
  const locs = new Map((await prisma.location.findMany({ where: { userId } })).map((l) => [l.name, l.id]));

  await prisma.customBreed.createMany({
    data: [
      { userId, species: 'COW', name: 'Limousin' },
      { userId, species: 'CHICKEN', name: 'Ross 308' },
    ],
  });

  // cows: parents first so mother/father ids exist
  const ids = new Map<string, number>();
  const ordered = [...SPECS].sort((a, b) => Number(!!a.mother || !!a.father) - Number(!!b.mother || !!b.father));
  const total = ordered.length;
  let n = 0;
  for (const s of ordered) {
    n += 1;
    const createdAt = new Date(Date.now() - (total - n) * 3 * 60 * 60 * 1000 - 5 * 60 * 1000);
    const status = s.status ?? 'ACTIVE';
    const cow = await prisma.cow.create({
      data: {
        userId,
        earTag: s.tag,
        earTagIsTemporary: s.tempTag ?? false,
        name: s.name,
        category: s.category,
        sex: s.sex,
        breed: s.breed,
        dateOfBirth: daysAgo(s.ageDays),
        colorMarkings: s.color,
        purpose: s.purpose,
        locationId: locs.get(s.location) ?? null,
        origin: s.bought ? 'BOUGHT' : 'BORN_ON_FARM',
        purchaseDate: s.bought ? daysAgo(s.bought.daysAgo) : null,
        seller: s.bought?.seller ?? null,
        purchasePrice: s.bought?.price ?? null,
        motherId: s.mother ? ids.get(s.mother) : null,
        fatherId: s.father ? ids.get(s.father) : null,
        fatherEarTag: s.fatherTag ?? null,
        registrationNumber: s.reg ?? null,
        notes: s.notes ?? null,
        status,
        statusDate: status === 'ACTIVE' ? null : daysAgo(s.statusDaysAgo ?? 0),
        statusReason: status === 'ACTIVE' ? null : (s.statusReason ?? null),
        salePrice: status === 'SOLD' ? (s.salePrice ?? null) : null,
        createdAt,
      },
    });
    ids.set(s.name, cow.id);

    const events: Prisma.CowEventCreateManyInput[] = [
      { userId, cowId: cow.id, type: 'REGISTERED', eventDate: new Date(Date.UTC(createdAt.getFullYear(), createdAt.getMonth(), createdAt.getDate())) },
    ];
    if (status !== 'ACTIVE') {
      events.push({
        userId,
        cowId: cow.id,
        type: 'STATUS_CHANGED',
        eventDate: daysAgo(s.statusDaysAgo ?? 0),
        data: { from: 'ACTIVE', to: status, reason: s.statusReason ?? null, price: s.salePrice ?? null },
      });
    }
    if (s.tag === 'XK-10420003') {
      events.push({ userId, cowId: cow.id, type: 'LOCATION_CHANGED', eventDate: daysAgo(30), data: { from: 'Stalla 2', to: 'Stalla 1' } });
    }
    if (s.tag === 'XK-10420018') {
      events.push({ userId, cowId: cow.id, type: 'CATEGORY_CHANGED', eventDate: daysAgo(45), data: { from: 'CALF', to: 'HEIFER' } });
    }
    await prisma.cowEvent.createMany({ data: events });

    for (let p = 0; p < (s.photos ?? 0); p++) {
      const stored = await storeSvg(userId, 'cows', cowSvg(s.breed, p + (s.tag.length % 3)));
      await prisma.cowPhoto.create({ data: { userId, cowId: cow.id, path: stored.path, thumbPath: stored.thumbPath, sortOrder: p } });
    }
  }

  // flocks
  const henPhoto = await storeSvg(userId, 'flocks', henSvg());
  const flocks = [
    {
      name: 'Koteci 1 – Pula vezë',
      breed: 'Lohmann Brown',
      purpose: 'EGGS' as const,
      acquiredDate: daysAgo(240),
      startingCount: 420,
      location: 'Koteci 1',
      notes: 'Blerë si pula të reja nga ferma e Shkodrës. Vezë çdo ditë, mbledhja në 8:00 dhe 16:00.',
      photo: henPhoto,
      mortality: [
        { daysAgo: 200, count: 3, cause: 'Shkaqe të panjohura' },
        { daysAgo: 120, count: 5, cause: 'Sëmundje' },
        { daysAgo: 48, count: 3, cause: 'Stres nga nxehtësia' },
        { daysAgo: 9, count: 1, cause: 'Lëndim' },
      ],
    },
    {
      name: 'Pulat e mishit – Seria 3',
      breed: 'Ross 308',
      purpose: 'MEAT' as const,
      acquiredDate: daysAgo(25),
      startingCount: 300,
      location: 'Koteci 2',
      notes: 'Merren për therje pas 6–7 javësh.',
      photo: null,
      mortality: [
        { daysAgo: 20, count: 4, cause: 'Të ftohtit' },
        { daysAgo: 11, count: 3, cause: 'Shkaqe të panjohura' },
        { daysAgo: 4, count: 2, cause: 'Sëmundje' },
      ],
    },
    {
      name: 'Pulat vendase',
      breed: 'Vendase',
      purpose: 'BOTH' as const,
      acquiredDate: daysAgo(2 * 365),
      startingCount: 60,
      location: 'Oborri',
      notes: 'Pula të lira në oborr, për familjen.',
      photo: null,
      mortality: [
        { daysAgo: 400, count: 6, cause: 'Grabitqar (dhelpër)' },
        { daysAgo: 210, count: 5, cause: 'Sëmundje' },
        { daysAgo: 90, count: 3, cause: 'Grabitqar (qen i egër)' },
        { daysAgo: 30, count: 2, cause: 'Mosha' },
      ],
    },
  ];
  const flockIds: number[] = [];
  for (const f of flocks) {
    const dead = f.mortality.reduce((a, m) => a + m.count, 0);
    const flock = await prisma.flock.create({
      data: {
        userId,
        name: f.name,
        breed: f.breed,
        purpose: f.purpose,
        acquiredDate: f.acquiredDate,
        startingCount: f.startingCount,
        currentCount: f.startingCount - dead,
        locationId: locs.get(f.location) ?? null,
        notes: f.notes,
        photoPath: f.photo?.path ?? null,
        thumbPath: f.photo?.thumbPath ?? null,
        createdAt: new Date(Date.now() - (6 + flocks.indexOf(f)) * 24 * 60 * 60 * 1000),
      },
    });
    flockIds.push(flock.id);
    await prisma.flockMortality.createMany({
      data: f.mortality.map((m) => ({ userId, flockId: flock.id, date: daysAgo(m.daysAgo), count: m.count, cause: m.cause })),
    });
  }

  const ctx: SeedCtx = { userId, cows: ids, flockIds, locs, large: args.large === 'true' };
  await seedHealth(ctx);
  await seedProduction(ctx);
  await seedBreeding(ctx);

  console.log(`\nSeeded ${SPECS.length} cows and ${flocks.length} flocks for ${email}.`);
  if (isDemo) console.log(`Demo login:  ${DEMO_EMAIL}  /  ${DEMO_PASSWORD}\n`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
