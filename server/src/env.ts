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

export const env = {
  databaseUrl: required('DATABASE_URL'),
  port: Number(process.env.PORT ?? 3001),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  sessionSecret,
  uploadDir: process.env.UPLOAD_DIR ?? 'uploads',
};

/** Absolute folder for private uploads. Never exposed through express.static. */
export const uploadRoot = path.resolve(import.meta.dirname, '..', env.uploadDir);
