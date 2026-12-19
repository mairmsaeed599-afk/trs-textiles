import express, { type Express, type Request, type Response } from 'express';
import { initDatabase } from '../server/db.ts';
import { router as apiRouter } from '../server/routes.ts';
import { securityHeaders } from '../server/middleware.ts';

let appPromise: Promise<Express> | null = null;

async function getApp(): Promise<Express> {
  if (!appPromise) {
    appPromise = (async () => {
      await initDatabase();
      const app = express();
      app.set('trust proxy', 1);
      app.disable('x-powered-by');
      app.use(securityHeaders);
      app.use(express.json({ limit: '2mb' }));
      app.use(express.urlencoded({ extended: true }));
      app.use('/api', apiRouter);
      return app;
    })();
  }
  return appPromise;
}

export default async function handler(req: Request, res: Response) {
  const app = await getApp();
  return app(req, res);
}
