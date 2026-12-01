import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { managementAuth } from './middleware/managementAuth.js';
import { mocksRouter } from './routes/mocks.js';
import { serveMockRouter } from './routes/serveMock.js';
import { shouldPersistMemory } from './services/filePersist.js';
import { usingMemoryStore } from './services/store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  const apiLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'mockflow-api',
      store: usingMemoryStore ? 'memory' : 'mongodb',
      memoryPersist: usingMemoryStore ? shouldPersistMemory() : false,
      managementAuth: Boolean(env.MANAGEMENT_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', apiLimiter);
  app.use('/api/mocks', managementAuth, mocksRouter);
  app.use('/mock/:slug', serveMockRouter);

  // Old/broken markdown doc URLs — never serve an empty SPA shell for these
  const docsUi =
    env.NODE_ENV === 'production'
      ? '/docs'
      : `${env.CORS_ORIGIN.split(',')[0]?.replace(/\/$/, '') || 'http://localhost:5173'}/docs`;

  app.get(['/docs/API.md', '/docs/ARCHITECTURE.md', '/docs/:file.md'], (_req, res) => {
    res.redirect(301, docsUi);
  });

  // Serve built client in production
  const clientDist = path.resolve(__dirname, '../../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/mock')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDist, 'index.html'), (err) => {
      if (err) next();
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
