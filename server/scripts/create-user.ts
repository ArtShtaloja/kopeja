/**
 * Creates the owner account (there is no public sign-up).
 *
 * Interactive:   npm run create-user
 * Non-interactive: npm run create-user -- --email a@b.com --password '...' --name 'Owner' --farm 'Farm'
 */
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../src/db';
import { ask, askHidden, parseArgs } from './prompt';

const MIN_PASSWORD = 8;

async function main() {
  const args = parseArgs(process.argv.slice(2));
  console.log('\nKopeja – create a user\n');

  const email = (args.email ?? (await ask('Email: '))).toLowerCase();
  if (!z.email().safeParse(email).success) fail('That does not look like a valid email address.');

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) fail(`A user with the email ${email} already exists. Use "npm run reset-password" instead.`);

  const ownerName = args.name ?? (await ask('Owner name: '));
  const farmName = args.farm ?? (await ask('Farm name: '));

  let password = args.password;
  if (!password) {
    password = await askHidden(`Password (min ${MIN_PASSWORD} characters): `);
    const again = await askHidden('Repeat password: ');
    if (password !== again) fail('The passwords do not match.');
  }
  if (password.length < MIN_PASSWORD) fail(`The password must be at least ${MIN_PASSWORD} characters.`);
  if (password.length > 72) fail('The password can be at most 72 characters.');

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { email, passwordHash, ownerName, farmName } });
  console.log(`\nUser created: ${user.email} (id ${user.id}). They can now log in at /hyr.\n`);
}

function fail(message: string): never {
  console.error(`\nError: ${message}\n`);
  process.exit(1);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
