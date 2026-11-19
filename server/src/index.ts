import { env } from './env';
import { prisma } from './db';
import { createApp } from './app';
import { startSessionCleanup } from './session';

const app = createApp();
const server = app.listen(env.port, () => {
  console.log(`Kopeja API listening on http://localhost:${env.port}`);
  startSessionCleanup();
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
