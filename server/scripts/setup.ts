/**
 * First-time setup for a fresh clone, in one command (plain Node, no shell commands, so it is meant to run on
 * macOS, Linux and Windows; only macOS has been tested):
 *   1. asks for the MySQL connection and writes .env (with a new random SESSION_SECRET)
 *   2. creates the database if it does not exist
 *   3. applies the migrations
 *   4. loads the demo data (skipped when the database already has accounts)
 *
 * Interactive:      npm run setup
 * Defaults:         npm run setup -- --yes            (127.0.0.1:3306, user root, no password, database kopeja)
 * Non-interactive:  npm run setup -- --port 3307 --user root --password '...' --database kopeja
 * Reload demo data: npm run setup -- --reset          (only the demo account; other accounts are never touched)
 *
 * Safe to run again: an existing .env is kept and existing data is not changed (unless --reset).
 * It does not import ../src (that needs a finished .env) and runs the existing npm scripts for the migrations and the seed.
 */
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import { ask, askHidden, parseArgs } from './prompt';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');
const SERVER_DIR = path.resolve(import.meta.dirname, '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');
const EXAMPLE_PATH = path.join(ROOT_DIR, '.env.example');
const DEMO_LOGIN = 'demo@kopeja.local  /  Demo12345!';

type Args = Record<string, string>;

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const interactive = args.yes !== 'true' && Boolean(process.stdin.isTTY);
  console.log('\nKopeja – first-time setup\n');

  // 1. Connection: from the existing .env, or asked now (.env is written only after the connection works)
  const envExists = existsSync(ENV_PATH);
  let databaseUrl: string;
  if (envExists) {
    const current = dotenv.parse(readFileSync(ENV_PATH));
    if (!current.DATABASE_URL) fail('.env exists but has no DATABASE_URL. Add it, or delete .env and run "npm run setup" again.');
    databaseUrl = current.DATABASE_URL;
    console.log('1/4  Using the existing .env');
    if (['host', 'port', 'user', 'password', 'database'].some((k) => k in args)) {
      console.log('     (connection options are ignored because .env already exists)');
    }
  } else {
    console.log('1/4  MySQL connection (press Enter to accept the value in brackets)');
    databaseUrl = await askConnection(args, interactive);
  }
  const { serverUrl, dbName, address } = splitDatabaseUrl(databaseUrl);

  // 2. Database
  const created = await ensureDatabase(serverUrl, dbName, address);
  if (!envExists) {
    writeNewEnv(databaseUrl);
    console.log('     Created .env with a new SESSION_SECRET');
  } else if (ensureSessionSecret()) {
    console.log('     Generated a new SESSION_SECRET in .env');
  }
  console.log(`2/4  Database "${dbName}" ${created ? 'created' : 'already exists'} on the MySQL server at ${address}`);

  // 3. Tables. The children get DATABASE_URL directly, so they always use the database checked above.
  // Prisma is pinned to 6.x on purpose, so hide its "update available" banner.
  const childEnv = { ...process.env, DATABASE_URL: databaseUrl, PRISMA_HIDE_UPDATE_MESSAGE: '1' };
  console.log('3/4  Tables: applying the migrations (nothing changes if they are up to date)...');
  runNpm(['run', '--silent', 'db:deploy'], childEnv, 'Applying the migrations failed (see the messages above).');

  // 4. Demo data
  const envValues = dotenv.parse(readFileSync(ENV_PATH));
  const accounts = await countAccounts(databaseUrl);
  let seeded = false;
  if (envValues.NODE_ENV === 'production') {
    console.log('4/4  Demo data skipped: NODE_ENV is "production" in .env (never load demo data on a real server)');
  } else if (accounts > 0 && args.reset !== 'true') {
    console.log(`4/4  Demo data skipped: the database already has ${accounts} account(s), and setup never changes existing data.`);
    console.log('     To reload the demo account (demo@kopeja.local) run: npm run setup -- --reset');
  } else {
    console.log('4/4  Loading the demo data (users, animals, photos, documents, milk, eggs...)');
    runNpm(['run', '--silent', 'seed'], childEnv, 'Loading the demo data failed (see the messages above).');
    seeded = true;
  }

  const clientPort = envValues.CLIENT_PORT || '5173';
  console.log('\nSetup finished. Start the app with:\n');
  console.log('    npm run dev\n');
  console.log(`Then open http://localhost:${clientPort} and log in${seeded ? ` with  ${DEMO_LOGIN}` : ''}.`);
  console.log('To create your own account (there is no sign-up page): npm run create-user\n');
}

/** Asks for (or takes from the flags) the MySQL connection and returns the DATABASE_URL. */
async function askConnection(args: Args, interactive: boolean): Promise<string> {
  const value = async (key: string, label: string, fallback: string) => {
    if (key in args) return args[key]!;
    if (!interactive) return fallback;
    return (await ask(`     ${label} [${fallback}]: `)) || fallback;
  };
  const host = await value('host', 'MySQL host', '127.0.0.1');
  const port = await value('port', 'MySQL port', '3306');
  const user = await value('user', 'MySQL user', 'root');
  const password =
    'password' in args ? args.password! : interactive ? await askHidden('     MySQL password (empty if none): ') : '';
  const database = await value('database', 'Database name', 'kopeja');

  const portNumber = Number(port);
  if (!Number.isInteger(portNumber) || portNumber < 1 || portNumber > 65535) fail(`"${port}" is not a valid port number.`);
  if (!user) fail('The MySQL user cannot be empty.');
  checkDatabaseName(database);
  return `mysql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${portNumber}/${database}`;
}

/** Splits DATABASE_URL into the database name and a URL for the same server that does not need that database to exist. */
function splitDatabaseUrl(databaseUrl: string) {
  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    fail('DATABASE_URL in .env is not a valid URL. It should look like mysql://root:@127.0.0.1:3306/kopeja');
  }
  if (url.protocol !== 'mysql:') fail('DATABASE_URL in .env must start with mysql://');
  const dbName = decodeURIComponent(url.pathname.replace(/^\//, ''));
  checkDatabaseName(dbName);
  const address = `${url.hostname}:${url.port || '3306'}`;
  url.pathname = '/information_schema';
  return { serverUrl: url.toString(), dbName, address };
}

function checkDatabaseName(name: string) {
  if (!/^[A-Za-z0-9_]{1,64}$/.test(name)) fail(`"${name}" is not a valid database name (use letters, digits and _ only).`);
}

/** Connects to the MySQL server and creates the database if needed. Returns true when it was created now. */
async function ensureDatabase(serverUrl: string, dbName: string, address: string): Promise<boolean> {
  const admin = new PrismaClient({ datasourceUrl: serverUrl, log: [] });
  try {
    const found = await admin.$queryRaw<unknown[]>`SELECT schema_name FROM information_schema.schemata WHERE schema_name = ${dbName}`;
    if (found.length > 0) return false;
    // dbName is checked against [A-Za-z0-9_] above, so it is safe inside the backticks
    await admin.$executeRawUnsafe(`CREATE DATABASE \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    return true;
  } catch (err) {
    const reason = String((err as Error).message ?? err).trim().split('\n').pop();
    fail(
      `Could not use MySQL at ${address}.\n       ${reason}\n` +
        '       Check that MySQL is running and that the port, user and password are right, then run "npm run setup" again.',
    );
  } finally {
    await admin.$disconnect();
  }
}

/** Writes .env from .env.example with the given DATABASE_URL and a new SESSION_SECRET. */
function writeNewEnv(databaseUrl: string) {
  if (!existsSync(EXAMPLE_PATH)) fail('.env.example is missing, so .env cannot be created.');
  let text = readFileSync(EXAMPLE_PATH, 'utf8');
  // Replacement functions, so "$" in a value is never treated as a replacement pattern
  text = setLine(text, 'DATABASE_URL', `"${databaseUrl}"`);
  text = setLine(text, 'SESSION_SECRET', `"${newSecret()}"`);
  writeFileSync(ENV_PATH, text);
}

/** Replaces a missing or placeholder SESSION_SECRET in an existing .env (same rule as src/env.ts). Returns true if changed. */
function ensureSessionSecret(): boolean {
  const text = readFileSync(ENV_PATH, 'utf8');
  const secret = dotenv.parse(text).SESSION_SECRET ?? '';
  if (secret.length >= 16 && !secret.startsWith('change-me')) return false;
  writeFileSync(ENV_PATH, setLine(text, 'SESSION_SECRET', `"${newSecret()}"`));
  return true;
}

function setLine(text: string, key: string, value: string): string {
  const re = new RegExp(`^${key}=.*$`, 'm');
  if (re.test(text)) return text.replace(re, () => `${key}=${value}`);
  return `${text.replace(/\n*$/, '\n')}${key}=${value}\n`;
}

function newSecret(): string {
  return randomBytes(48).toString('hex');
}

async function countAccounts(databaseUrl: string): Promise<number> {
  const db = new PrismaClient({ datasourceUrl: databaseUrl, log: [] });
  try {
    return await db.user.count();
  } finally {
    await db.$disconnect();
  }
}

/** Runs an npm script of the server package with the same npm that started this script (no shell needed, also on Windows). */
function runNpm(npmArgs: string[], env: NodeJS.ProcessEnv, failMessage: string) {
  const npmCli = process.env.npm_execpath;
  const result = npmCli
    ? spawnSync(process.execPath, [npmCli, ...npmArgs], { cwd: SERVER_DIR, env, stdio: 'inherit' })
    : spawnSync('npm', npmArgs, { cwd: SERVER_DIR, env, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) fail(failMessage);
}

function fail(message: string): never {
  console.error(`\nError: ${message}\n`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
