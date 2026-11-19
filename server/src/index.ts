import os from 'node:os';
import { env } from './env';
import { prisma } from './db';
import { createApp } from './app';
import { startSessionCleanup } from './session';

function lanAddresses(): string[] {
  const out: string[] = [];
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const a of addrs ?? []) {
      if (a.family === 'IPv4' && !a.internal) out.push(a.address);
    }
  }
  return out;
}

const app = createApp();
const server = app.listen(env.port, env.host, () => {
  const web = env.clientPort;
  const lan = lanAddresses().map((ip) => `http://${ip}:${web}`);
  console.log(`\nKopeja API listening on http://${env.host}:${env.port} (reached through the web app's /api proxy)`);
  console.log('Open the app:');
  console.log(`  This computer:  http://localhost:${web}`);
  if (lan.length) console.log(`  Same Wi-Fi:     ${lan.join('   ')}`);
  console.log('Phone from anywhere: in VS Code open the Ports tab, forward port 5173 (not 3001) and open the');
  console.log('  https://…devtunnels.ms address on your phone. Then set APP_URL (and TUNNEL_URL) in .env to that');
  console.log('  address so QR codes open on the phone.');
  console.log(`  QR codes currently point to: ${env.appUrl}${env.tunnelUrl ? `  (tunnel: ${env.tunnelUrl})` : ''}\n`);
  startSessionCleanup();
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
