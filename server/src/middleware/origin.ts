import type { RequestHandler } from 'express';
import { env } from '../env';
import { AppError } from '../lib/http';
import { sq } from '@kopeja/shared';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const allowedOrigins = new Set<string>(
  [env.appUrl, env.tunnelUrl, `http://localhost:${env.clientPort}`, `http://127.0.0.1:${env.clientPort}`].filter(
    (v): v is string => !!v,
  ),
);

function isTunnelHost(hostname: string): boolean {
  return !env.isProd && hostname.endsWith('.devtunnels.ms');
}

/**
 * CSRF defence in depth on top of SameSite=Lax cookies: a browser request that changes data must
 * come from this app's own origin (same host the request was sent to), APP_URL, TUNNEL_URL,
 * or (in development) any *.devtunnels.ms address.
 */
export const originCheck: RequestHandler = (req, _res, next) => {
  if (!MUTATING.has(req.method)) return next();
  const origin = req.get('origin');
  if (!origin) return next(); // non-browser clients (curl, scripts) send no Origin

  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return next(new AppError(403, sq.errors.generic.forbidden));
  }
  const sameHost = url.host === req.get('host');
  if (sameHost || allowedOrigins.has(url.origin) || isTunnelHost(url.hostname)) return next();
  next(new AppError(403, sq.errors.generic.forbiddenOrigin));
};
