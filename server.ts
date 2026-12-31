import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { initDatabase, isDbConnected } from './server/db.ts';
import { CategoryModel, ProductModel } from './server/models.ts';
import { router as apiRouter } from './server/routes.ts';
import { securityHeaders, csrfProtection } from './server/middleware.ts';

async function startServer() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Securely serve uploaded product/banner/receipt images with strict path confinement
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.get('/uploads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename);
    const resolved = path.resolve(uploadsDir, filename);
    if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  // Dynamic SEO endpoints: robots.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        'Disallow: /checkout',
        'Disallow: /account',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const staticPaths = [
      '/',
      '/products',
      '/new-arrivals',
      '/featured',
      '/sale',
      '/about',
      '/contact',
      '/track-order',
      '/privacy-policy',
      '/terms-conditions',
      '/shipping-return-policy',
    ];

    let catUrls: string[] = [];
    let prodUrls: string[] = [];

    if (isDbConnected()) {
      try {
        const cats = await CategoryModel.find({ is_active: true })
          .sort({ sort_order: 1 })
          .select({ slug: 1 })
          .lean();
        const prods = await ProductModel.find({ status: 'active' })
          .sort({ updated_at: -1 })
          .limit(500)
          .select({ slug: 1, updated_at: 1 })
          .lean();

        catUrls = cats.map(
          (c) => `<url><loc>${baseUrl}/category/${encodeURIComponent(c.slug)}</loc></url>`
        );
        prodUrls = prods.map(
          (p) =>
            `<url><loc>${baseUrl}/product/${encodeURIComponent(p.slug)}</loc><lastmod>${String(p.updated_at || '').slice(0, 10)}</lastmod></url>`
        );
      } catch {
        // Serve static URLs if DB query transiently fails
      }
    }

    const urls = [
      ...staticPaths.map((p) => `<url><loc>${baseUrl}${p}</loc></url>`),
      ...catUrls,
      ...prodUrls,
    ];

    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
      );
  });

  // Mount REST APIs with CSRF protection for cookie sessions
  app.use('/api', csrfProtection, apiRouter);

  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        etag: true,
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(`${path.sep}index.html`)) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TRS TEXTILES server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TRS TEXTILES server:', err);
  process.exit(1);
});
