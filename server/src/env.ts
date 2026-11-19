import path from 'node:path';
import dotenv from 'dotenv';

// A single .env lives in the repo root and is shared by the server and the CLI scripts.
dotenv.config({ path: path.resolve(import.meta.dirname, '../../.env'), quiet: true });

function required(name: string): string {
  const v = process.env[name];
  if (!v || v.trim() === '') {
    console.error(`Missing environment variable ${name}. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
  return v;
}

const sessionSecret = required('SESSION_SECRET');
if (sessionSecret.length < 16 || sessionSecret.startsWith('change-me')) {
  console.error('SESSION_SECRET must be a long random string. See .env.example.');
  process.exit(1);
}

function originOf(value: string | undefined): string | null {
  if (!value || !value.trim()) return null;
  try {
    return new URL(value.trim()).origin;
  } catch {
    console.error(`Invalid URL in .env: ${value}`);
    process.exit(1);
  }
}

const clientPort = Number(process.env.CLIENT_PORT ?? 5173);

export const env = {
  databaseUrl: required('DATABASE_URL'),
  /** The API only listens on this address. Phones reach it through the Vite proxy on the client port. */
  host: process.env.HOST ?? '127.0.0.1',
  port: Number(process.env.PORT ?? 3001),
  clientPort,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  sessionSecret,
  uploadDir: process.env.UPLOAD_DIR ?? 'uploads',
  /** Only enable when the app is served over HTTPS directly (not needed for local use or dev tunnels). */
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  /** Address used inside QR codes. */
  appUrl: originOf(process.env.APP_URL) ?? `http://localhost:${clientPort}`,
  /** Optional dev tunnel address (VS Code port forwarding), e.g. https://xxxx-5173.euw.devtunnels.ms */
  tunnelUrl: originOf(process.env.TUNNEL_URL),
};

/** Absolute folder for private uploads. Never exposed through express.static. */
export const uploadRoot = path.resolve(import.meta.dirname, '..', env.uploadDir);
