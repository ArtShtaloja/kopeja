import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './env';
import { sessionMiddleware } from './session';
import { requireAuth } from './middleware/auth';
import { originCheck } from './middleware/origin';
import { errorHandler, notFound } from './middleware/error';
import { authRouter } from './routes/auth';
import { backupRouter } from './routes/backup';
import { breedingRouter } from './routes/breeding';
import { cowsRouter } from './routes/cows';
import { dashboardRouter } from './routes/dashboard';
import { documentsRouter } from './routes/documents';
import { eggsRouter } from './routes/eggs';
import { feedingRouter } from './routes/feeding';
import { filesRouter } from './routes/files';
import { flocksRouter } from './routes/flocks';
import { healthRouter } from './routes/health';
import { listsRouter } from './routes/lists';
import { qrRouter, appConfig } from './routes/qr';
import { remindersRouter } from './routes/reminders';
import { reportsRouter } from './routes/reports';
import { searchRouter } from './routes/search';
import { milkRouter } from './routes/milk';
import { settingsRouter } from './routes/settings';
import { weightsRouter } from './routes/weights';
import { sq } from '@kopeja/shared';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // The API sits behind the Vite proxy (and, remotely, a dev tunnel): trust only loopback hops, so
  // req.ip is the real client address (rate limiting works per user, not "everyone is 127.0.0.1").
  app.set('trust proxy', 'loopback');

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

  app.get('/api/ping', (_req, res) => {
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
        res.status(429).json({ message: sq.errors.generic.tooManyRequests });
      },
    }),
  );
  app.use('/api', originCheck);
  app.use('/api', sessionMiddleware);

  app.use('/api/auth', authRouter);
  app.use('/api/lists', requireAuth, listsRouter);
  app.use('/api/dashboard', requireAuth, dashboardRouter);
  app.use('/api/breeding', requireAuth, breedingRouter);
  app.use('/api/reminders', requireAuth, remindersRouter);
  app.use('/api/search', requireAuth, searchRouter);
  app.use('/api/qr', requireAuth, qrRouter);
  app.use('/api/reports', requireAuth, reportsRouter);
  app.use('/api/backup', requireAuth, backupRouter);
  app.get('/api/config', requireAuth, (_req, res) => {
    res.json(appConfig());
  });
  app.use('/api/cows', requireAuth, cowsRouter);
  app.use('/api/flocks', requireAuth, flocksRouter);
  app.use('/api/health', requireAuth, healthRouter);
  app.use('/api/documents', requireAuth, documentsRouter);
  app.use('/api/feeding', requireAuth, feedingRouter);
  app.use('/api/milk', requireAuth, milkRouter);
  app.use('/api/eggs', requireAuth, eggsRouter);
  app.use('/api/weights', requireAuth, weightsRouter);
  app.use('/api/settings', requireAuth, settingsRouter);
  app.use('/api/files', requireAuth, filesRouter);
  app.use('/api', notFound);

  app.use(errorHandler);
  return app;
}
