import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './env';
import { sessionMiddleware } from './session';
import { requireAuth } from './middleware/auth';
import { errorHandler, notFound } from './middleware/error';
import { authRouter } from './routes/auth';
import { cowsRouter } from './routes/cows';
import { dashboardRouter } from './routes/dashboard';
import { filesRouter } from './routes/files';
import { flocksRouter } from './routes/flocks';
import { listsRouter } from './routes/lists';
import { settingsRouter } from './routes/settings';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (env.isProd) app.set('trust proxy', 1);

  const csp = helmet.contentSecurityPolicy.getDefaultDirectives();
  app.use(
    helmet({
      contentSecurityPolicy: { directives: { ...csp, 'img-src': ["'self'", 'data:', 'blob:'] } },
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  if (!env.isProd) {
    app.use('/api', (req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
      });
      next();
    });
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      limit: 600,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      handler: (_req, res) => {
        res.status(429).json({ message: 'Shumë kërkesa. Prisni pak dhe provoni përsëri.' });
      },
    }),
  );
  app.use('/api', sessionMiddleware);

  app.use('/api/auth', authRouter);
  app.use('/api/lists', requireAuth, listsRouter);
  app.use('/api/dashboard', requireAuth, dashboardRouter);
  app.use('/api/cows', requireAuth, cowsRouter);
  app.use('/api/flocks', requireAuth, flocksRouter);
  app.use('/api/settings', requireAuth, settingsRouter);
  app.use('/api/files', requireAuth, filesRouter);
  app.use('/api', notFound);

  // In production the built client is served by this same server.
  const clientDist = path.resolve(import.meta.dirname, '../../client/dist');
  if (env.isProd && existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.use((_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
