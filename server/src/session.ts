import session from 'express-session';
import { prisma } from './db';
import { env } from './env';

declare module 'express-session' {
  interface SessionData {
    userId?: number;
  }
}

const IDLE_TTL_MS = 12 * 60 * 60 * 1000; // browser-session logins: 12h of inactivity
export const REMEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000; // "Më mbaj të kyçur": 30 days

function expiryFor(sess: session.SessionData): Date {
  const exp = sess.cookie?.expires;
  return exp ? new Date(exp) : new Date(Date.now() + IDLE_TTL_MS);
}

/** express-session store backed by the `sessions` table (managed by Prisma migrations). */
class PrismaSessionStore extends session.Store {
  get(sid: string, cb: (err?: unknown, session?: session.SessionData | null) => void) {
    prisma.session
      .findUnique({ where: { sid } })
      .then(async (row) => {
        if (!row) return cb(null, null);
        if (row.expiresAt.getTime() <= Date.now()) {
          await prisma.session.deleteMany({ where: { sid } });
          return cb(null, null);
        }
        cb(null, JSON.parse(row.data) as session.SessionData);
      })
      .catch((err) => cb(err));
  }

  set(sid: string, sess: session.SessionData, cb?: (err?: unknown) => void) {
    const data = JSON.stringify(sess);
    const expiresAt = expiryFor(sess);
    const userId = sess.userId ?? null;
    prisma.session
      .upsert({
        where: { sid },
        create: { sid, data, expiresAt, userId },
        update: { data, expiresAt, userId },
      })
      .then(() => cb?.())
      .catch((err) => cb?.(err));
  }

  touch(sid: string, sess: session.SessionData, cb?: () => void) {
    prisma.session
      .updateMany({ where: { sid }, data: { expiresAt: expiryFor(sess) } })
      .then(() => cb?.())
      .catch(() => cb?.());
  }

  destroy(sid: string, cb?: (err?: unknown) => void) {
    prisma.session
      .deleteMany({ where: { sid } })
      .then(() => cb?.())
      .catch((err) => cb?.(err));
  }
}

export const sessionStore = new PrismaSessionStore();

/** Remove expired sessions now and then. */
export function startSessionCleanup() {
  const run = () => prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => {});
  void run();
  setInterval(run, 60 * 60 * 1000).unref();
}

export const sessionMiddleware = session({
  name: 'kopeja.sid',
  secret: env.sessionSecret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
  },
});
