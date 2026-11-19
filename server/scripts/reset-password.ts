/**
 * Resets a user's password and signs them out everywhere.
 *
 * Interactive:   npm run reset-password
 * Non-interactive: npm run reset-password -- --email a@b.com --password '...'
 */
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db';
import { ask, askHidden, parseArgs } from './prompt';

const MIN_PASSWORD = 8;

async function main() {
  const args = parseArgs(process.argv.slice(2));
  console.log('\nKopeja – reset a password\n');

  const email = (args.email ?? (await ask('Email of the user: '))).toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) fail(`No user found with the email ${email}.`);

  let password = args.password;
  if (!password) {
    password = await askHidden(`New password (min ${MIN_PASSWORD} characters): `);
    const again = await askHidden('Repeat new password: ');
    if (password !== again) fail('The passwords do not match.');
  }
  if (password.length < MIN_PASSWORD) fail(`The password must be at least ${MIN_PASSWORD} characters.`);
  if (password.length > 72) fail('The password can be at most 72 characters.');

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  await prisma.session.deleteMany({ where: { userId: user.id } });
  console.log(`\nPassword updated for ${email}. All existing sessions were signed out.\n`);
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
