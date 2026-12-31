import express, { type Express, type Request, type Response } from 'express';
import { ensureDbConnected, getDbError, isDbConnected } from '../server/db.js';
import { router as apiRouter } from '../server/routes.js';
import { securityHeaders } from '../server/middleware.js';

let cachedApp: Express | null = null;

function createExpressApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: isDbConnected(),
      database: isDbConnected() ? 'mongodb_connected' : 'mongodb_connecting_or_disconnected',
      message: getDbError() || 'Connected to MongoDB.',
    });
  });

  app.use('/api', apiRouter);
  return app;
}

function getApp(): Express {
  if (!cachedApp) {
    cachedApp = createExpressApp();
  }
  return cachedApp;
}

export default async function handler(req: Request, res: Response) {
  try {
    if (req.path !== '/api/health' && !isDbConnected()) {
      const connected = await ensureDbConnected();
      if (!connected) {
        if (!res.headersSent) {
          return res.status(503).json({
            error: 'Database/backend temporarily waking up. Please retry.',
            retryable: true,
          });
        }
        return;
      }
    }
    const app = getApp();
    return app(req, res);
  } catch (err) {
    console.error('API handler error:', err);
    if (!res.headersSent) {
      return res.status(503).json({
        error: 'Database/backend temporarily waking up. Please retry.',
        retryable: true,
      });
    }
  }
}