import express, { type Express, type Request, type Response } from 'express';
import { initDatabase } from '../server/db.js';
import { router as apiRouter } from '../server/routes.js';
import { securityHeaders } from '../server/middleware.js';

let appPromise: Promise<Express> | null = null;

function createExpressApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/api', apiRouter);
  return app;
}

async function getApp(): Promise<Express> {
  if (!appPromise) {
    appPromise = (async () => {
      await initDatabase();
      return createExpressApp();
    })().catch((err) => {
      appPromise = null;
      throw err;
    });
  }
  return appPromise;
}

export default async function handler(req: Request, res: Response) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (err) {
    appPromise = null;
    console.error('API handler error:', err);
    if (!res.headersSent) {
      return res.status(503).json({
        error: 'Database/backend temporarily waking up. Please retry.',
        retryable: true,
      });
    }
  }
}
