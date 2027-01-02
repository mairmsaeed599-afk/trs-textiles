import { createShareRouter } from './shareRoutes.js';
import mongoose from 'mongoose';
import os from 'node:os';
import reviewsRouter from './routes/reviews.js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { initDatabase, ensureDbConnected, escapeRegex, getDbError, getSeedCatalog, isDbConnected } from './db.js';
import {
  BannerModel,
  BrandModel,
  CartItemModel,
  CategoryModel,
  ContactInquiryModel,
  CouponModel,
  NewsletterSubscriberModel,
  OrderModel,
  ProductModel,
  ReviewModel,
  SiteSettingModel,
  SubcategoryModel,
  UserModel,
  WishlistItemModel,
  getNextSequence,
  nowIso,
  type OrderItemSubdoc,
  type ProductDoc,
  OtpCodeModel
} from './models.js';
import {
  hashPassword,
  verifyPassword,
  signToken,
  setSessionCookie,
  clearSessionCookie,
  optionalAuth,
  requireAuth,
  requireAdmin,
  isSafeUrl,
  toSlug,
  type AuthedRequest,
} from './auth.js';
import { createRateLimiter } from './middleware.js';
import {
  isSmtpConfigured,
  sendOrderConfirmationEmail,
  sendAdminNewOrderAlert,
  sendOrderStatusUpdateEmail,
  sendPasswordResetEmail,
  sendContactInquiryAlert,
  sendMail, sendOtpCodeMail
} from './mailer.js';
import { runFabricConcierge, type AssistantHistoryItem } from './assistant.js';

export const router = express.Router();

const authLimiter = createRateLimiter({
  keyPrefix: 'auth',
  windowMs: 15 * 60 * 1000,
  maxRequests: 25,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

const orderLimiter = createRateLimiter({
  keyPrefix: 'order',
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  message: 'Too many checkout requests. Please wait a few minutes and try again.',
});

const publicFormLimiter = createRateLimiter({
  keyPrefix: 'form',
  windowMs: 15 * 60 * 1000,
  maxRequests: 25,
  message: 'Too many requests. Please wait a moment before trying again.',
});

const assistantLimiter = createRateLimiter({
  keyPrefix: 'assistant',
  windowMs: 15 * 60 * 1000,
  maxRequests: 45,
  message: 'Too many assistant messages in a short time. Please wait a moment and try again.',
});

const UPLOADS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'uploads')
  : path.resolve(process.cwd(), 'uploads');
try {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
} catch {
  // Read-only serverless filesystem
}

const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIMES[file.mimetype] || '.jpg';
      cb(null, `trs_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIMES[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WebP images are permitted.'));
    }
  },
});

function wrap(
  fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<void> | void
) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch((err) => {
      console.error('[TRS API Error]', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'An internal server error occurred. Please try again.' });
      }
    });
  };
}

// Health check always accessible even before MONGODB_URI is set
router.get('/health', (_req: Request, res: Response) => {
  res.json({
    ok: isDbConnected(),
    database: isDbConnected() ? 'mongodb_connected' : 'mongodb_not_configured',
    message: getDbError() || 'Connected to MongoDB.',
  });
});

// Require live MongoDB connection for write & account/admin data routes;
// allow health, ZIP export (pre-setup), and read-only storefront catalog routes to render cleanly before MONGODB_URI is set
router.use(async (req: Request, res: Response, next: NextFunction) => {
  const isReadOnlyStorefront =
    (req.method === 'GET' || req.method === 'HEAD') &&
    (req.path === '/health' ||
      req.path === '/admin/export-zip' ||
      req.path === '/storefront' ||
      req.path === '/categories' ||
      req.path === '/products' ||
      req.path.startsWith('/products/'));

  if (isReadOnlyStorefront || (req.method === 'POST' && req.path === '/assistant/chat')) {
    return next();
  }
  if (!isDbConnected()) {
    res.status(503).json({
      error:
        getDbError() ||
        'MongoDB is not connected yet. Please add MONGODB_URI in Settings > Secrets (or .env) and restart.',
    });
    return;
  }
  next();
});

// ============================================================================
// SHARED MONGODB HYDRATION HELPERS
// ============================================================================

async function getSettingsMap(): Promise<Record<string, string>> {
  if (!isDbConnected()) {
    return { ...getSeedCatalog().settings };
  }
  const rows = await SiteSettingModel.find().lean();
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

const routeCache = new Map<string, { expiresAt: number; staleUntil: number; data: unknown }>();
const routeInFlight = new Map<string, Promise<unknown>>();

async function withRouteCache<T>(
  key: string,
  ttlMs: number,
  staleMs: number,
  loader: () => Promise<T>,
  fallback: T,
): Promise<T> {
  const now = Date.now();
  const hit = routeCache.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.data as T;
  }

  const isEmptyPayload = (val: unknown): boolean => {
    if (Array.isArray(val)) {
      if (val.length === 0) return true;
      if (val.length === 7 && Array.isArray(val[0]) && Array.isArray(val[3])) {
        const noProducts = val[3].length === 0 && val[4].length === 0 && val[5].length === 0;
        const noCatalog = val[0].length === 0 && val[1].length === 0;
        return noCatalog || (noProducts && val[1].length === 0);
      }
    }
    return false;
  };

  let pending = routeInFlight.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = loader()
      .then((data) => {
        if (!isEmptyPayload(data)) {
          const tNow = Date.now();
          routeCache.set(key, {
            data,
            expiresAt: tNow + ttlMs,
            staleUntil: tNow + ttlMs + staleMs,
          });
          return data;
        }
        if (hit && hit.staleUntil > Date.now() && !isEmptyPayload(hit.data)) {
          return hit.data as T;
        }
        return data;
      })
      .catch((err) => {
        if (hit && hit.staleUntil > Date.now() && !isEmptyPayload(hit.data)) {
          return hit.data as T;
        }
        console.error('[ROUTE_CACHE_FAIL]', key, err instanceof Error ? err.message : err);
        return fallback;
      })
      .finally(() => {
        routeInFlight.delete(key);
      });
    routeInFlight.set(key, pending);
  }

  try {
    return await Promise.race([
      pending,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error('route-cache-race-timeout')), 26000),
      ),
    ]);
  } catch {
    const latest = routeCache.get(key);
    if (latest && latest.staleUntil > Date.now()) {
      return latest.data as T;
    }
    return fallback;
  }
}

async function getCategoriesWithSubs(includeInactive = false) {
  const pickProductImage = (p: any): string => {
    if (Array.isArray(p?.images)) {
      for (const img of p.images) {
        if (typeof img === 'string' && img.trim()) return img.trim();
        if (img && typeof img.url === 'string' && img.url.trim()) return img.url.trim();
      }
    }
    if (typeof p?.image_url === 'string' && p.image_url.trim()) return p.image_url.trim();
    if (typeof p?.image === 'string' && p.image.trim()) return p.image.trim();
    return '';
  };

  const resolveImage = (explicit: unknown, fallback: string): string => {
    if (typeof explicit === 'string' && explicit.trim()) return explicit.trim();
    return fallback || '';
  };

  if (!isDbConnected()) {
    const seed = getSeedCatalog();
    const countBySub = new Map<number, number>();
    const imgBySub = new Map<number, string>();
    const imgByCat = new Map<number, string>();

    for (const p of seed.products) {
      if (p.status === 'active') {
        if (p.subcategory_id !== null) {
          countBySub.set(p.subcategory_id, (countBySub.get(p.subcategory_id) || 0) + 1);
        }
        const pImg = pickProductImage(p);
        if (pImg) {
          if (p.subcategory_id !== null && !imgBySub.has(p.subcategory_id)) {
            imgBySub.set(p.subcategory_id, pImg);
          }
          if (p.category_id !== null && !imgByCat.has(p.category_id)) {
            imgByCat.set(p.category_id, pImg);
          }
        }
      }
    }

    return seed.categories.map((c: any) => {
      const childSubs = seed.subcategories
        .filter((s: any) => s.category_id === c.id)
        .map((s: any) => {
          const fallbackImg = imgBySub.get(s.id) || imgByCat.get(c.id) || '';
          const imageUrl = resolveImage(s.image_url ?? s.image, fallbackImg);
          return {
            ...s,
            image_url: imageUrl,
            is_active: Boolean(s.is_active),
            product_count: countBySub.get(s.id) || 0,
          };
        });
      const subSum = childSubs.reduce((acc: number, s: any) => acc + s.product_count, 0);
    const totalProducts = Math.max(subSum, countByCat.get(Number(c.id)) || 0);
      const subFallbackImg = childSubs.find((s: any) => s.image_url)?.image_url || '';
      const catFallbackImg = imgByCat.get(c.id) || subFallbackImg || '';
      return {
        ...c,
        image_url: resolveImage(c.image_url ?? c.image, catFallbackImg),
        is_active: Boolean(c.is_active),
        product_count: totalProducts,
        subcategories: childSubs,
      };
    });
  }

  const catFilter = {};
  const subFilter = {};

  const isRetryableSocketError = (err: unknown): boolean => {
    const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
    return msg.includes('reset') || msg.includes('closed') || msg.includes('econnreset') || msg.includes('topology');
  };

  const safeQuery = async <T>(label: string, fallback: T, fn: () => Promise<T>): Promise<T> => {
    try {
      return await fn();
    } catch (err) {
      if (!isRetryableSocketError(err)) {
        console.error('[CAT_QUERY_FAIL]', label, err instanceof Error ? err.message : err);
        return fallback;
      }
      try {
        return await fn();
      } catch (retryErr) {
        console.error('[CAT_QUERY_FAIL]', label, retryErr instanceof Error ? retryErr.message : retryErr);
        return fallback;
      }
    }
  };

  const [rawCats, subs, counts, catCounts, sampleProducts] = await Promise.all([
    safeQuery('categories', [], () => CategoryModel.find(catFilter).sort({ sort_order: 1, id: 1 }).maxTimeMS(2500).lean() as any),
    safeQuery('subcategories', [], () => SubcategoryModel.find(subFilter).sort({ sort_order: 1, id: 1 }).maxTimeMS(2500).lean() as any),
    safeQuery(
      'subCounts',
      [],
      () =>
        ProductModel.aggregate<{ _id: number; count: number }>([
          { $match: { status: 'active' } },
          { $group: { _id: "$subcategory_id", count: { $sum: 1 } } },
        ]).option({ maxTimeMS: 8000 }) as any,
    ),
    safeQuery(
      'catCounts',
      [],
      () =>
        ProductModel.aggregate<{ _id: number; count: number }>([
          { $match: { status: 'active' } },
          { $group: { _id: "$category_id", count: { $sum: 1 } } },
        ]).option({ maxTimeMS: 8000 }) as any,
    ),
    safeQuery(
      'sampleProducts',
      [],
      () =>
        ProductModel.find({ status: "active" })
          .sort({ is_featured: -1, created_at: -1, id: -1 })
          .select({ category_id: 1, subcategory_id: 1, category_name: 1, category_slug: 1, images: 1, image_url: 1, image: 1 })
          .select('id category_id subcategory_id images status').limit(80)
          .maxTimeMS(2500)
          .lean() as any,
    ),
  ]);

  let filteredCats = Array.isArray(rawCats) ? rawCats : [];
  let filteredSubs = Array.isArray(subs) ? subs : [];
  if (!includeInactive) {
    filteredCats = filteredCats.filter((c: any) => c?.is_active !== false);
    filteredSubs = filteredSubs.filter((s: any) => s?.is_active !== false);
  }

  let cats: any[] = filteredCats;
  if (!includeInactive && cats.length === 0) {
    const anyCats = await safeQuery(
      'anyCategories',
      [],
      () => CategoryModel.find({}).sort({ sort_order: 1, id: 1 }).maxTimeMS(2500).lean() as any,
    );
    if (anyCats.length > 0) {
      cats = anyCats;
    } else {
      const derived = new Map<number, any>();
      for (const p of sampleProducts as any[]) {
        const cid = Number(p.category_id);
        if (!Number.isFinite(cid) || cid <= 0) continue;
        if (!derived.has(cid)) {
          const slug = String(p.category_slug || "").trim() || `category-${cid}`;
          const name = String(p.category_name || "").trim() || slug;
          derived.set(cid, {
            id: cid,
            name,
            slug,
            description: "",
            image_url: "",
            sort_order: cid,
            is_active: true,
          });
        }
      }
      cats = Array.from(derived.values()).sort((a, b) => a.sort_order - b.sort_order);
    }
  }

  const countBySub = new Map<number, number>((counts || []).map((c: any) => [Number(c._id), Number(c.count)]));
  const countByCat = new Map<number, number>((catCounts || []).map((c: any) => [Number(c._id), Number(c.count)]));
  const imgBySub = new Map<number, string>();
  const imgByCat = new Map<number, string>();

  for (const p of (sampleProducts || []) as any[]) {
    const pImg = pickProductImage(p);
    if (!pImg) continue;
    if (p.subcategory_id !== null && p.subcategory_id !== undefined) {
      const subId = Number(p.subcategory_id);
      if (!imgBySub.has(subId)) imgBySub.set(subId, pImg);
    }
    if (p.category_id !== null && p.category_id !== undefined) {
      const catId = Number(p.category_id);
      if (!imgByCat.has(catId)) imgByCat.set(catId, pImg);
    }
  }

  return cats.map((c: any) => {
    const childSubs = filteredSubs
      .filter((s: any) => Number(s.category_id) === Number(c.id))
      .map((s: any) => {
        const fallbackImg = imgBySub.get(Number(s.id)) || imgByCat.get(Number(c.id)) || "";
        const imageUrl = resolveImage(s.image_url ?? s.image, fallbackImg);
        return {
          ...s,
          image_url: imageUrl,
          is_active: Boolean(s.is_active),
          product_count: countBySub.get(Number(s.id)) || 0,
        };
      });
    const subSum = childSubs.reduce((acc: number, s: any) => acc + s.product_count, 0);
    const totalProducts = Math.max(subSum, countByCat.get(Number(c.id)) || 0);
    const subFallbackImg = childSubs.find((s: any) => s.image_url)?.image_url || "";
    const catFallbackImg = imgByCat.get(Number(c.id)) || subFallbackImg || "";
    return {
      ...c,
      image_url: resolveImage(c.image_url ?? c.image, catFallbackImg),
      is_active: Boolean(c.is_active),
      product_count: totalProducts,
      subcategories: childSubs,
    };
  });
}
async function hydrateProducts(
  products: Array<Omit<ProductDoc, 'free_shipping'> & { free_shipping?: boolean }>,
  includeRatings = false
): Promise<Record<string, unknown>[]> {
  const safeProducts = Array.isArray(products) ? products.filter(Boolean) : [];
  if (safeProducts.length === 0) return [];

  if (!isDbConnected()) {
    const seed = getSeedCatalog() || {};
    const categories = Array.isArray(seed.categories) ? seed.categories : [];
    const subcategories = Array.isArray(seed.subcategories) ? seed.subcategories : [];
    const brands = Array.isArray(seed.brands) ? seed.brands : [];
    const reviews = Array.isArray(seed.reviews) ? seed.reviews : [];
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const subMap = new Map(subcategories.map((s) => [s.id, s]));
    const brandMap = new Map(brands.map((b) => [b.id, b]));
    const ratingMap = new Map<number, { avg: number | null; count: number }>();

    if (includeRatings) {
      const grouped = new Map<number, number[]>();
      for (const r of reviews) {
        if (r.status === 'approved') {
          const arr = grouped.get(r.product_id) || [];
          arr.push(r.rating);
          grouped.set(r.product_id, arr);
        }
      }
      for (const [pid, ratings] of grouped.entries()) {
        const sum = ratings.reduce((a, b) => a + b, 0);
        ratingMap.set(pid, {
          avg: Math.round((sum / ratings.length) * 10) / 10,
          count: ratings.length,
        });
      }
    }

    return safeProducts.map((p) => {
      const cat = catMap.get(p.category_id);
      const sub = p.subcategory_id !== null ? subMap.get(p.subcategory_id) : undefined;
      const brand = p.brand_id ? brandMap.get(p.brand_id) : undefined;
      const ratingInfo = ratingMap.get(p.id);
      return {
        ...p,
        category_name: cat?.name || '',
        category_slug: cat?.slug || '',
        subcategory_name: sub?.name || '',
        subcategory_slug: sub?.slug || '',
        brand_name: brand?.name || '',
        colors: Array.isArray(p.colors) ? p.colors : [],
        sizes: Array.isArray(p.sizes) ? p.sizes : [],
        images: Array.isArray(p.images) ? p.images : [],
        is_featured: Boolean(p.is_featured),
        is_new_arrival: Boolean(p.is_new_arrival),
        free_shipping: Boolean(p.free_shipping),
        ...(includeRatings
          ? { avg_rating: ratingInfo?.avg ?? null, review_count: ratingInfo?.count ?? 0 }
          : {}),
      };
    });
  }

  const [cats, filteredSubs, brands] = await Promise.all([
    CategoryModel.find().select({ id: 1, name: 1, slug: 1 }).lean(),
    SubcategoryModel.find().select({ id: 1, name: 1, slug: 1 }).lean(),
    BrandModel.find().select({ id: 1, name: 1, slug: 1 }).lean(),
  ]);

  const catMap = new Map(cats.map((c) => [c.id, c]));
  const subMap = new Map(filteredSubs.map((s) => [s.id, s]));
  const brandMap = new Map(brands.map((b) => [b.id, b]));

  const ratingMap = new Map<number, { avg: number | null; count: number }>();
  if (includeRatings) {
    const productIds = products.map((p) => p.id);
    const agg = await ReviewModel.aggregate<{ _id: number; avg: number; count: number }>([
      { $match: { product_id: { $in: Array.from(new Set((Array.isArray(productIds) ? productIds : []).map((n: any) => Number(n)).filter((n: number) => Number.isFinite(n)))) }, status: 'approved' } },
      { $group: { _id: '$product_id', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    for (const r of agg) {
      ratingMap.set(Number(r._id), {
        avg: Math.round(r.avg * 10) / 10,
        count: Number(r.count),
      });
    }
  }

  return products.map((p) => {
    const cat = catMap.get(p.category_id);
    const sub = p.subcategory_id !== null ? subMap.get(p.subcategory_id) : undefined;
    const brand = p.brand_id ? brandMap.get(p.brand_id) : undefined;
    const ratingInfo = ratingMap.get(p.id);
    return {
      ...p,
      category_name: cat?.name || '',
      category_slug: cat?.slug || '',
      subcategory_name: sub?.name || '',
      subcategory_slug: sub?.slug || '',
      brand_name: brand?.name || '',
      colors: Array.isArray(p.colors) ? p.colors : [],
      sizes: Array.isArray(p.sizes) ? p.sizes : [],
      images: Array.isArray(p.images) ? p.images : [],
      is_featured: Boolean(p.is_featured),
      is_new_arrival: Boolean(p.is_new_arrival),
        free_shipping: Boolean(p.free_shipping),
      ...(includeRatings
        ? { avg_rating: ratingInfo?.avg ?? null, review_count: ratingInfo?.count ?? 0 }
        : {}),
    };
  });
}

// ============================================================================
// AUTHENTICATION & ADMIN SETUP
// ============================================================================

router.get(
  '/auth/admin-status',
  wrap(async (_req, res) => {
    const envConfigured = Boolean(
      process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0
    );
    const existingAdmin = await UserModel.findOne({ role: 'admin' }).select({ id: 1 }).lean();
    res.json({
      needsSetup: !envConfigured && !existingAdmin,
      envConfigured,
    });
  })
);

router.post(
  '/auth/admin-bootstrap',
  authLimiter,
  wrap(async (req, res) => {
    const envConfigured = Boolean(
      process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0
    );
    if (envConfigured) {
      res
        .status(403)
        .json({ error: 'Administrator credentials are managed by server environment configuration.' });
      return;
    }
    const existingAdmin = await UserModel.findOne({ role: 'admin' }).select({ id: 1 }).lean();
    if (existingAdmin) {
      res
        .status(409)
        .json({ error: 'Administrator account has already been claimed. Please sign in.' });
      return;
    }

    const { name, email, password } = req.body as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
    };
    const cleanName = typeof name === 'string' && name.trim() ? name.trim() : 'TRS Administrator';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPass = typeof password === 'string' ? password : '';

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please provide a valid administrator email address.' });
      return;
    }
    if (rawPass.length < 8) {
      res.status(400).json({ error: 'Administrator password must be at least 8 characters long.' });
      return;
    }

    const hash = hashPassword(rawPass);
    try {
      const id = await getNextSequence('users');
      await UserModel.create({
        id,
        name: cleanName,
        email: cleanEmail,
        phone: '',
        password_hash: hash,
        role: 'admin',
        is_active: true,
        created_at: nowIso(),
      });
      const token = signToken(id, 'admin');
      setSessionCookie(req, res, token);
      res.status(201).json({
        token,
        user: {
          id,
          name: cleanName,
          email: cleanEmail,
          phone: '',
          role: 'admin',
          address: '',
          city: '',
          postal_code: '',
        },
      });
    } catch {
      res.status(409).json({ error: 'That email address is already registered.' });
    }
  })
);

router.post(
  '/auth/register',
  authLimiter,
  wrap(async (req, res) => {
    const { name, email, phone, password } = req.body as {
      name?: unknown;
      email?: unknown;
      phone?: unknown;
      password?: unknown;
    };
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const rawPass = typeof password === 'string' ? password : '';

    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (rawPass.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const existing = await UserModel.findOne({ email: cleanEmail }).select({ id: 1 }).lean();
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const id = await getNextSequence('users');
    await UserModel.create({
      id,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      password_hash: hashPassword(rawPass),
      role: 'customer',
      is_active: true,
      created_at: nowIso(),
    });
    const token = signToken(id, 'customer');
    setSessionCookie(req, res, token);

    res.status(201).json({
      token,
      user: {
        id,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: 'customer',
        address: '',
        city: '',
        postal_code: '',
      },
    });
  })
);

router.post(
  '/auth/login',
  authLimiter,
  wrap(async (req, res) => {
    const { email, password } = req.body as { email?: unknown; password?: unknown };
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPass = typeof password === 'string' ? password : '';
    if (!cleanEmail || !rawPass) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const envAdminPass = process.env.ADMIN_PASSWORD?.trim();
    const envAdminEmail = (process.env.ADMIN_EMAIL?.trim() || 'admin@trstextiles.pk').toLowerCase();
    if (envAdminPass && cleanEmail === envAdminEmail) {
      const passBuf = Buffer.from(rawPass);
      const envBuf = Buffer.from(envAdminPass);
      if (passBuf.length === envBuf.length && crypto.timingSafeEqual(passBuf, envBuf)) {
        let adminRow = await UserModel.findOne({ email: cleanEmail }).lean();
        if (!adminRow) {
          const id = await getNextSequence('users');
          const created = await UserModel.create({
            id,
            name: 'TRS Administrator',
            email: cleanEmail,
            phone: '',
            password_hash: hashPassword(envAdminPass),
            role: 'admin',
            is_active: true,
            created_at: nowIso(),
          });
          adminRow = created.toObject();
        } else if (adminRow.role !== 'admin' || !adminRow.is_active) {
          await UserModel.updateOne({ id: adminRow.id }, { $set: { role: 'admin', is_active: true } });
        }
        const token = signToken(adminRow.id, 'admin');
        setSessionCookie(req, res, token);
        res.json({
          token,
          user: {
            id: adminRow.id,
            name: adminRow.name,
            email: adminRow.email,
            phone: adminRow.phone || '',
            role: 'admin',
            address: adminRow.address || '',
            city: adminRow.city || '',
            postal_code: adminRow.postal_code || '',
          },
        });
        return;
      }
    }

    const user = await UserModel.findOne({ email: cleanEmail }).lean();
    if (!user || !verifyPassword(rawPass, String(user.password_hash))) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (!user.is_active) {
      res
        .status(403)
        .json({ error: 'This account has been suspended. Please contact TRS Textiles support.' });
      return;
    }

    const role = user.role === 'admin' ? 'admin' : 'customer';
    const token = signToken(user.id, role);
    setSessionCookie(req, res, token);
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role,
        address: user.address || '',
        city: user.city || '',
        postal_code: user.postal_code || '',
      },
    });
  })
);

router.post('/auth/logout', (req: Request, res: Response) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

router.post('/auth/otp/request', authLimiter, async (req: Request, res: Response) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const marketingOptIn = Boolean(req.body?.marketingOptIn);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = crypto.createHash('sha256').update(`${email}:${code}`).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await OtpCodeModel.updateMany({ email, used: false }, { $set: { used: true } });
    await OtpCodeModel.create({ email, codeHash, expiresAt, attempts: 0, used: false });

    if (marketingOptIn) {
      await UserModel.updateOne(
        { email },
        { $setOnInsert: { email, role: 'customer' }, $set: { marketingOptIn: true } },
        { upsert: true }
      );
    }

    const sent = await sendOtpCodeMail(email, code, { brandName: 'TRS TEXTILES', heading: 'Code Requested', expiresMinutes: 30 });

    if (!sent) {
      return res.status(500).json({ error: 'Could not send verification email. Try again.' });
    }

    return res.json({ ok: true, message: 'Verification code sent.' });
  } catch (err) {
    console.error('[TRS OTP Request]', err);
    return res.status(500).json({ error: 'Failed to process OTP request.' });
  }
});

router.post('/auth/otp/verify', authLimiter, async (req: Request, res: Response) => {
  try {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const code = String(req.body?.code || '').trim();
      if (!email || !/^\d{6}$/.test(code)) {
        return res.status(400).json({ error: 'Enter a valid 6-digit code.' });
      }

      const record = await OtpCodeModel.findOne({ email, used: false }).sort({ createdAt: -1 });
      if (!record || record.expiresAt.getTime() < Date.now()) {
        return res.status(400).json({ error: 'Code expired or invalid. Request a new code.' });
      }
      if (record.attempts >= 5) {
        record.used = true;
        await record.save();
        return res.status(429).json({ error: 'Too many attempts. Request a new code.' });
      }

      const expectedHash = crypto.createHash('sha256').update(`${email}:${code}`).digest('hex');
      const valid =
        record.codeHash.length === expectedHash.length &&
        crypto.timingSafeEqual(Buffer.from(record.codeHash), Buffer.from(expectedHash));

      if (!valid) {
        record.attempts += 1;
        await record.save();
        return res.status(400).json({ error: 'Incorrect verification code.' });
      }

      record.used = true;
      await record.save();

      let user = await UserModel.findOne({ email });
      if (!user) {
        const nextUserId = await getNextSequence('users');
        user = await UserModel.findOneAndUpdate(
          { email },
          {
            $setOnInsert: {
              id: nextUserId,
              email,
              name: email.split('@')[0],
              role: 'customer',
            },
          },
          { upsert: true, new: true }
        );
      }

      const role: 'customer' | 'admin' = user?.role === 'admin' ? 'admin' : 'customer';
      const numericId =
        typeof user?.id === 'number' && Number.isFinite(user.id)
          ? user.id
          : await getNextSequence('users');
      const token = signToken(numericId, role);
      setSessionCookie(req, res, token);
      return res.json({ token, user });
  } catch (err: any) {
    console.error('[TRS OTP Verify]', err);
    const detail = err?.code ? ` (${err.code})` : '';
    const msg = typeof err?.message === 'string' && err.message ? err.message : 'Please try again.';
    return res.status(500).json({ error: `Failed to verify code${detail}: ${msg}` });
  }
});

router.post(
  '/auth/forgot-password',
  authLimiter,
  wrap(async (req, res) => {
    const cleanEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!cleanEmail) {
      res.status(400).json({ error: 'Please enter your registered email address.' });
      return;
    }

    const user = await UserModel.findOne({ email: cleanEmail }).select({ id: 1 }).lean();
    if (!user) {
      res.json({
        message: 'If an account matches that email, a password reset code has been sent to your inbox.',
      });
      return;
    }

    const rawCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    const codeHash = crypto.createHash('sha256').update(rawCode).digest('hex');
    const expiresAt = Date.now() + 15 * 60 * 1000;

    await UserModel.updateOne(
      { id: user.id },
      { $set: { reset_token_hash: codeHash, reset_token_expires: expiresAt } }
    );

    if (isSmtpConfigured()) {
      void sendPasswordResetEmail(cleanEmail, rawCode);
    } else {
      console.info(`[TRS Password Reset] SMTP not configured. Reset code for ${cleanEmail}: ${rawCode}`);
    }

    res.json({
      message: isSmtpConfigured()
        ? 'If an account matches that email, a verification code has been sent to your email address (valid for 15 minutes).'
        : 'A password reset code has been generated. Configure SMTP in .env to deliver reset emails automatically, or check server logs during local testing.',
    });
  })
);

router.post(
  '/auth/reset-password',
  authLimiter,
  wrap(async (req, res) => {
    const { email, code, newPassword } = req.body as {
      email?: unknown;
      code?: unknown;
      newPassword?: unknown;
    };
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
    const rawNewPass = typeof newPassword === 'string' ? newPassword : '';

    if (!cleanEmail || !cleanCode || rawNewPass.length < 8) {
      res
        .status(400)
        .json({ error: 'Email, verification code, and a new password (min 8 characters) are required.' });
      return;
    }

    const user = await UserModel.findOne({ email: cleanEmail })
      .select({ id: 1, reset_token_hash: 1, reset_token_expires: 1 })
      .lean();

    if (
      !user ||
      !user.reset_token_hash ||
      !user.reset_token_expires ||
      user.reset_token_expires < Date.now()
    ) {
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }

    const codeHash = crypto.createHash('sha256').update(cleanCode).digest('hex');
    if (codeHash !== user.reset_token_hash) {
      res.status(400).json({ error: 'Invalid verification code.' });
      return;
    }

    await UserModel.updateOne(
      { id: user.id },
      {
        $set: {
          password_hash: hashPassword(rawNewPass),
          reset_token_hash: null,
          reset_token_expires: null,
        },
      }
    );

    res.json({ message: 'Password updated successfully. You may now sign in with your new password.' });
  })
);

router.get('/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
  res.json({ user: req.user });
});

// ============================================================================
// PUBLIC STOREFRONT APIs
// ============================================================================

router.get(
  '/storefront',
  wrap(async (_req, res) => {
    if (!isDbConnected()) {
      const seed = getSeedCatalog();
      const categories = await getCategoriesWithSubs(false);
      const banners = [...seed.banners].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
      const brands = [...seed.brands].sort((a, b) => a.name.localeCompare(b.name));
      const featuredRaw = seed.products.filter((p) => p.is_featured).slice(0, 8);
      const newRaw = seed.products.filter((p) => p.is_new_arrival).slice(0, 8);
      const saleRaw = seed.products
        .filter((p) => p.discount_price !== null && p.discount_price < p.price)
        .sort((a, b) => b.price - (b.discount_price || b.price) - (a.price - (a.discount_price || a.price)))
        .slice(0, 8);

      const [featuredProducts, newArrivals, saleProducts] = await Promise.all([
        hydrateProducts(featuredRaw),
        hydrateProducts(newRaw),
        hydrateProducts(saleRaw),
      ]);

      res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
      res.json({
        categories,
        banners,
        brands,
        featuredProducts,
        newArrivals,
        saleProducts,
        settings: { ...seed.settings },
      });
      return;
    }

    const safeStep = async <T>(step: string, fallback: T, fn: () => Promise<T>): Promise<T> => {
      const timeoutMs = Number(process.env.STOREFRONT_STEP_TIMEOUT_MS) || 25000;
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([
          fn(),
          new Promise<T>((_, reject) => {
            timer = setTimeout(() => reject(new Error('storefront-step-timeout:' + step)), timeoutMs);
          }),
        ]);
      } catch (err) {
        console.error('[STOREFRONT_FAIL]', step, err instanceof Error ? err.message : err);
        return fallback;
      } finally {
        if (timer) clearTimeout(timer);
      }
    };

    const emptyStorefrontTuple = [[], [], [], [], [], [], {}] as const;

    const [categories, banners, brands, featuredRaw, newRaw, saleRaw, settings] = await withRouteCache(
      'storefront:raw:v4',
      45_000,
      15 * 60_000,
      () =>
        Promise.all([
          safeStep('categories', [], async () => {
            const cats = await getCategoriesWithSubs(false);
            if (Array.isArray(cats) && cats.length > 0) return cats;
            const seedCats = getSeedCatalog().categories.filter((c) => c.is_active !== false);
            return seedCats.map((c) => ({ ...c, product_count: 0, subcategories: [] }));
          }),
          safeStep('banners', [], () =>
            BannerModel.find({ is_active: true }).sort({ sort_order: 1, id: 1 }).maxTimeMS(5000).lean(),
          ),
          safeStep('brands', [], () =>
            BrandModel.find({ is_active: true }).sort({ name: 1 }).maxTimeMS(5000).lean(),
          ),
          safeStep('featuredRaw', [], () =>
            ProductModel.find({ status: 'active', is_featured: true })
              .sort({ created_at: -1, id: -1 })
              .limit(8)
              .maxTimeMS(5000)
              .select('id title slug price discount_price is_featured is_new_arrival status created_at image_url images category_id subcategory_id brand_id')
              .lean(),
          ),
          safeStep('newRaw', [], () =>
            ProductModel.find({ status: 'active', is_new_arrival: true })
              .sort({ created_at: -1, id: -1 })
              .limit(8)
              .maxTimeMS(5000)
              .select('id title slug price discount_price is_featured is_new_arrival status created_at image_url images category_id subcategory_id brand_id')
              .lean(),
          ),
          safeStep('saleRaw', [], () =>
            ProductModel.find({ status: 'active' })
              .sort({ created_at: -1, id: -1 })
              .limit(50)
              .maxTimeMS(5000)
              .select('id title slug price discount_price is_featured is_new_arrival status created_at image_url images category_id subcategory_id brand_id')
              .lean(),
          ),
          safeStep('settings', {}, () => getSettingsMap()),
        ]),
      emptyStorefrontTuple as unknown as [any[], any[], any[], any[], any[], any[], Record<string, string>],
    );

    const sortedSale = [...saleRaw]
      .filter((p) => typeof p.discount_price === 'number' && p.discount_price > 0 && p.discount_price < p.price)
      .sort((a, b) => b.price - (b.discount_price || b.price) - (a.price - (a.discount_price || a.price)))
      .slice(0, 8);

    const [featuredProducts, newArrivals, saleProducts] = await Promise.all([
      safeStep('hydrateFeatured', [], () => hydrateProducts(featuredRaw)),
      safeStep('hydrateNew', [], () => hydrateProducts(newRaw)),
      safeStep('hydrateSale', [], () => hydrateProducts(sortedSale)),
    ]);

    const TIKTOK_URL = 'https://www.tiktok.com/@trstextile.store';
    const normalizedSettings = {
      ...(settings || {}),
      tiktok_url: TIKTOK_URL,
      social_tiktok: TIKTOK_URL,
    };

    if (!res.headersSent) {


      res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');

      let finalCategories = Array.isArray(categories) && categories.length > 0 ? categories : [];
      if (finalCategories.length === 0) {
        const liveCats = await withRouteCache(
          'categories:active:v3',
          60_000,
          15 * 60_000,
          () => getCategoriesWithSubs(false),
          [],
        );
        if (Array.isArray(liveCats) && liveCats.length > 0) {
          finalCategories = liveCats;
        }
      }
      if (finalCategories.length === 0) {
        finalCategories = getSeedCatalog().categories
          .filter((c) => c.is_active !== false)
          .map((c) => ({ ...c, product_count: 0, subcategories: [] }));
      }
      res.json({
        categories: finalCategories,

          banners,

          brands,

          featuredProducts,

          newArrivals,

          saleProducts,

          settings: normalizedSettings,

        });

      }
  })
);

router.get(
  '/categories',
  wrap(async (_req, res) => {
    let categories = await withRouteCache(
      'categories:active:v3',
      60_000,
      15 * 60_000,
      () => getCategoriesWithSubs(false),
      [],
    );
    if (!Array.isArray(categories) || categories.length === 0) {
      const seedCats = getSeedCatalog().categories.filter((c) => c.is_active !== false);
      categories = seedCats.map((c) => ({ ...c, product_count: 0, subcategories: [] }));
    }
    res.set('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
    res.json({ categories });
  })
);

router.get(
  '/products',
  wrap(async (req, res) => {
    const q = req.query as Record<string, unknown>;
    const category = typeof q.category === 'string' ? q.category.trim() : '';
    const subcategory = typeof q.subcategory === 'string' ? q.subcategory.trim() : '';
    const fabric = typeof q.fabric === 'string' ? q.fabric.trim() : '';
    const brand = typeof q.brand === 'string' ? q.brand.trim() : '';
    const search = typeof q.search === 'string' ? q.search.trim() : '';
    const minPrice = typeof q.minPrice === 'string' ? q.minPrice : '';
    const maxPrice = typeof q.maxPrice === 'string' ? q.maxPrice : '';
    const featured = q.featured === 'true';
    const newArrival = q.newArrival === 'true';
    const onSale = q.onSale === 'true';
    const inStock = q.inStock === 'true';
    const sort = typeof q.sort === 'string' ? q.sort : 'newest';
    const limit = typeof q.limit === 'string' ? q.limit : '';
    const page = typeof q.page === 'string' ? q.page : '';

    const effectivePrice = (p: ProductDoc) =>
      p.discount_price !== null && p.discount_price > 0 ? p.discount_price : p.price;

    if (!isDbConnected()) {
      const seed = getSeedCatalog();
      const fabrics = Array.from(
        new Set(seed.products.map((p) => p.fabric_type).filter(Boolean))
      ).sort();

      let list = seed.products.map((p) => ({ ...p, free_shipping: Boolean((p as { free_shipping?: boolean }).free_shipping) })) as unknown as ProductDoc[];

      if (category) {
        const catDoc = seed.categories.find((c) => c.slug === category);
        if (!catDoc) {
          res.json({ products: [], fabrics, total: 0, page: 1, limit: 1, totalPages: 1 });
          return;
        }
        list = list.filter((p) => p.category_id === catDoc.id);
      }
      if (subcategory) {
        const subLower = subcategory.toLowerCase();
        const subIds = new Set(
          seed.subcategories
            .filter((s) => s.slug === subcategory || s.name.toLowerCase() === subLower)
            .map((s) => s.id)
        );
        list = list.filter((p) => p.subcategory_id !== null && subIds.has(p.subcategory_id));
      }
      if (fabric) {
        const fabLower = fabric.toLowerCase();
        list = list.filter((p) => p.fabric_type.toLowerCase() === fabLower);
      }
      if (brand) {
        const bLower = brand.toLowerCase();
        const bIds = new Set(
          seed.brands
            .filter((b) => b.slug === brand || b.name.toLowerCase() === bLower)
            .map((b) => b.id)
        );
        list = list.filter((p) => p.brand_id !== null && bIds.has(p.brand_id));
      }
      if (search) {
        const sLower = search.toLowerCase();
        const matchedSubIds = new Set(
          seed.subcategories
            .filter((s) => s.name.toLowerCase().includes(sLower))
            .map((s) => s.id)
        );
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes(sLower) ||
            p.description.toLowerCase().includes(sLower) ||
            p.fabric_type.toLowerCase().includes(sLower) ||
            p.sku.toLowerCase().includes(sLower) ||
            (p.subcategory_id !== null && matchedSubIds.has(p.subcategory_id))
        );
      }
      if (featured) list = list.filter((p) => p.is_featured);
      if (newArrival) list = list.filter((p) => p.is_new_arrival);
      if (inStock) list = list.filter((p) => p.stock_quantity > 0);
      if (onSale) list = list.filter((p) => p.discount_price !== null && p.discount_price < p.price);
      if (minPrice && !Number.isNaN(Number(minPrice))) {
        list = list.filter((p) => effectivePrice(p) >= Number(minPrice));
      }
      if (maxPrice && !Number.isNaN(Number(maxPrice))) {
        list = list.filter((p) => effectivePrice(p) <= Number(maxPrice));
      }

      list.sort((a, b) => {
        switch (sort) {
          case 'price_asc':
            return effectivePrice(a) - effectivePrice(b);
          case 'price_desc':
            return effectivePrice(b) - effectivePrice(a);
          case 'name_asc':
            return a.name.localeCompare(b.name);
          case 'name_desc':
            return b.name.localeCompare(a.name);
          case 'featured':
            if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
            return b.id - a.id;
          default:
            return b.id - a.id;
        }
      });

      const total = list.length;
      const parsedLimit =
        limit && !Number.isNaN(Number(limit)) ? Math.max(1, Math.min(60, Number(limit))) : 0;
      const parsedPage = page && !Number.isNaN(Number(page)) ? Math.max(1, Number(page)) : 1;
      const sliced =
        parsedLimit > 0
          ? list.slice((parsedPage - 1) * parsedLimit, parsedPage * parsedLimit)
          : list;
      const hydrated = await hydrateProducts(sliced, true);

      res.json({
        products: hydrated,
        fabrics,
        total,
        page: parsedPage,
        limit: parsedLimit || total || 1,
        totalPages: parsedLimit > 0 ? Math.max(1, Math.ceil(total / parsedLimit)) : 1,
      });
      return;
    }

    const filter: Record<string, unknown> = { status: 'active' };

    if (category) {
      const catDoc = await CategoryModel.findOne({ slug: category }).select({ id: 1 }).lean();
      if (!catDoc) {
        const fabrics = (await ProductModel.distinct('fabric_type', { status: 'active' }).maxTimeMS(5000)).filter((f): f is string => typeof f === 'string' && f.trim().length > 0);
        res.json({ products: [], fabrics: fabrics.sort(), total: 0, page: 1, limit: 1, totalPages: 1 });
        return;
      }
      filter.category_id = catDoc.id;
    }

    if (subcategory) {
      const subRegex = new RegExp(`^${escapeRegex(subcategory)}$`, 'i');
      const subQuery: Record<string, unknown> = {
        $or: [{ slug: subcategory }, { name: subRegex }],
      };
      if (typeof filter.category_id === 'number') {
        subQuery.category_id = filter.category_id;
      }
      const subDocs = await SubcategoryModel.find(subQuery)
        .select({ id: 1 })
        .lean();
      if (subDocs.length === 0) {
        const fabrics = (await ProductModel.distinct('fabric_type', { status: 'active' }).maxTimeMS(5000)).filter((f): f is string => typeof f === 'string' && f.trim().length > 0);
        res.json({ products: [], fabrics: fabrics.sort(), total: 0, page: 1, limit: 1, totalPages: 1 });
        return;
      }
      filter.subcategory_id = { $in: subDocs.map((s) => s.id) };
    }

    if (fabric) {
      filter.fabric_type = new RegExp(`^${escapeRegex(fabric)}$`, 'i');
    }

    if (brand) {
      const brandRegex = new RegExp(`^${escapeRegex(brand)}$`, 'i');
      const brandDocs = await BrandModel.find({
        $or: [{ slug: brand }, { name: brandRegex }],
      })
        .select({ id: 1 })
        .lean();
      if (brandDocs.length === 0) {
        const fabrics = (await ProductModel.distinct('fabric_type', { status: 'active' }).maxTimeMS(5000)).filter((f): f is string => typeof f === 'string' && f.trim().length > 0);
        res.json({ products: [], fabrics: fabrics.sort(), total: 0, page: 1, limit: 1, totalPages: 1 });
        return;
      }
      filter.brand_id = { $in: brandDocs.map((b) => b.id) };
    }

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      const matchedSubs = await SubcategoryModel.find({ name: rx }).select({ id: 1 }).lean();
      const orClauses: Record<string, unknown>[] = [
        { name: rx },
        { description: rx },
        { fabric_type: rx },
        { sku: rx },
      ];
      if (matchedSubs.length > 0) {
        orClauses.push({ subcategory_id: { $in: matchedSubs.map((s) => s.id) } });
      }
      filter.$or = orClauses;
    }

    if (featured) filter.is_featured = true;
    if (newArrival) filter.is_new_arrival = true;
    if (inStock) filter.stock_quantity = { $gt: 0 };

    const exprClauses: Record<string, unknown>[] = [];
    const effectivePriceExpr = { $ifNull: ['$discount_price', '$price'] };
    if (minPrice && !Number.isNaN(Number(minPrice))) {
      exprClauses.push({ $gte: [effectivePriceExpr, Number(minPrice)] });
    }
    if (maxPrice && !Number.isNaN(Number(maxPrice))) {
      exprClauses.push({ $lte: [effectivePriceExpr, Number(maxPrice)] });
    }
    if (onSale) {
      exprClauses.push({ $and: [{ $gt: ['$discount_price', 0] }, { $lt: ['$discount_price', '$price'] }] });
    }
    if (exprClauses.length === 1) {
      filter.$expr = exprClauses[0];
    } else if (exprClauses.length > 1) {
      filter.$expr = { $and: exprClauses };
    }

    const allMatched = await withRouteCache(
      'products:matched:' + JSON.stringify({ filter, sort }),
      30_000,
      10 * 60_000,
      () => ProductModel.find(filter).maxTimeMS(5000).lean(),
      [],
    );

    allMatched.sort((a, b) => {
      switch (sort) {
        case 'price_asc':
          return effectivePrice(a) - effectivePrice(b);
        case 'price_desc':
          return effectivePrice(b) - effectivePrice(a);
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'name_desc':
          return b.name.localeCompare(a.name);
        case 'featured':
          if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
          return b.created_at.localeCompare(a.created_at) || b.id - a.id;
        default:
          return b.created_at.localeCompare(a.created_at) || b.id - a.id;
      }
    });

    const total = allMatched.length;
    const parsedLimit =
      limit && !Number.isNaN(Number(limit)) ? Math.max(1, Math.min(60, Number(limit))) : 0;
    const parsedPage = page && !Number.isNaN(Number(page)) ? Math.max(1, Number(page)) : 1;

    const sliced =
      parsedLimit > 0
        ? allMatched.slice((parsedPage - 1) * parsedLimit, parsedPage * parsedLimit)
        : allMatched;

    const [hydrated, fabricsRaw] = await Promise.all([
      hydrateProducts(sliced, true),
      withRouteCache(
        'products:fabrics:active',
        120_000,
        15 * 60_000,
        () => ProductModel.distinct('fabric_type', { status: 'active' }).maxTimeMS(5000),
        [],
      ),
    ]);

    if (res.headersSent) return;


    res.json({


      products: hydrated,


      fabrics: (fabricsRaw as string[]).sort(),
      total,
      page: parsedPage,
      limit: parsedLimit || total || 1,
      totalPages: parsedLimit > 0 ? Math.max(1, Math.ceil(total / parsedLimit)) : 1,
    });
  })
);

router.get(
  '/products/:slug',
  wrap(async (req, res) => {
    const slug = String(req.params.slug || '').trim();
    const numericId = /^\d+$/.test(slug) ? Number(slug) : null;

    if (!isDbConnected()) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const query = numericId !== null ? { $or: [{ slug }, { id: numericId }] } : { slug };

    const row = await ProductModel.findOne(query).lean();
    if (!row) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const hydratedList = await hydrateProducts([row], false);
    const [reviews, relatedRaw] = await Promise.all([
      ReviewModel.find({ product_id: row.id, status: 'approved' }).sort({ created_at: -1 }).lean().catch(() => []),
      ProductModel.find({ category_id: row.category_id, _id: { $ne: row._id }, status: 'active' })
        .sort({ is_featured: -1, created_at: -1 })
        .limit(4)
        .lean()
        .catch(() => []),
    ]);
    const relatedProducts = await hydrateProducts(relatedRaw, false).catch(() => []);

    res.json({
      product: hydratedList[0],
      reviews,
      relatedProducts,
    });
  })
);

router.post(
  '/products/:id/reviews',
  publicFormLimiter,
  optionalAuth,
  wrap(async (req, res) => {
    const productId = Number(req.params.id);
    if (Number.isNaN(productId)) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const { customer_name, rating, title, comment } = req.body as {
      customer_name?: unknown;
      rating?: unknown;
      title?: unknown;
      comment?: unknown;
    };
    const product = await ProductModel.findOne({ id: productId }).select({ id: 1 }).lean();
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const name = (req.user?.name || (typeof customer_name === 'string' ? customer_name : '')).trim();
    const cleanComment = typeof comment === 'string' ? comment.trim() : '';
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const numRating = Number(rating);

    if (!name || !cleanComment || Number.isNaN(numRating) || numRating < 1 || numRating > 5) {
      res.status(400).json({ error: 'Please provide your name, rating (1-5), and review comment.' });
      return;
    }

    const id = await getNextSequence('reviews');
    const created = await ReviewModel.create({
      id,
      product_id: productId,
      user_id: req.user?.id ?? null,
      customer_name: name,
      rating: numRating,
      title: cleanTitle,
      comment: cleanComment,
      status: 'pending',
      created_at: nowIso(),
    });

    res.status(201).json({
      review: created.toObject(),
      pendingApproval: true,
      message: 'Thank you! Your review has been submitted and will appear once approved by our team.',
    });
  })
);

router.post(
  '/coupons/validate',
  wrap(async (req, res) => {
    const cleanCode = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const sub = Number(req.body?.subtotal || 0);
    if (!cleanCode) {
      res.status(400).json({ error: 'Please enter a coupon code.' });
      return;
    }

    const coupon = await CouponModel.findOne({ code: cleanCode, is_active: true }).lean();
    if (!coupon) {
      res.status(404).json({ error: 'Coupon code not found or inactive.' });
      return;
    }
    if (coupon.expires_at && coupon.expires_at < new Date().toISOString().slice(0, 10)) {
      res.status(400).json({ error: 'This coupon has expired.' });
      return;
    }
    if (coupon.used_count >= coupon.max_uses) {
      res.status(400).json({ error: 'This coupon has reached its redemption limit.' });
      return;
    }
    if (sub < coupon.min_order_amount) {
      res.status(400).json({
        error: `Minimum order of Rs. ${coupon.min_order_amount.toLocaleString()} required for this coupon.`,
      });
      return;
    }

    const discountAmount =
      coupon.discount_type === 'percentage'
        ? Math.round((sub * coupon.discount_value) / 100)
        : Math.min(sub, coupon.discount_value);

    res.json({
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discount_type: coupon.discount_type,
        discount_value: coupon.discount_value,
        discountAmount,
      },
    });
  })
);

router.post(
  '/contact',
  publicFormLimiter,
  wrap(async (req, res) => {
    const { name, email, phone, subject, message } = req.body as Record<string, unknown>;
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const cleanSubject = typeof subject === 'string' ? subject.trim() : '';
    const cleanMessage = typeof message === 'string' ? message.trim() : '';

    if (!cleanName || !cleanEmail || !cleanSubject || !cleanMessage) {
      res.status(400).json({ error: 'Name, email, subject, and message are required.' });
      return;
    }

    const id = await getNextSequence('contact_inquiries');
    await ContactInquiryModel.create({
      id,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'new',
      admin_notes: '',
      created_at: nowIso(),
    });

    const settings = await getSettingsMap();
    void sendContactInquiryAlert({
      adminEmail: settings.support_email || process.env.ADMIN_EMAIL || '',
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      subject: cleanSubject,
      message: cleanMessage,
    });

    res.status(201).json({
      id,
      message: 'Thank you for contacting TRS TEXTILES. Our customer care team will respond shortly.',
    });
  })
);

router.post(
  '/newsletter',
  publicFormLimiter,
  wrap(async (req, res) => {
    const cleanEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const existing = await NewsletterSubscriberModel.findOne({ email: cleanEmail }).lean();
    if (!existing) {
      const id = await getNextSequence('newsletter_subscribers');
      await NewsletterSubscriberModel.create({ id, email: cleanEmail, created_at: nowIso() });
    }
    res.status(201).json({ message: 'Thank you for subscribing to TRS TEXTILES seasonal updates.' });
  })
);

router.post(
  '/assistant/chat',
  assistantLimiter,
  wrap(async (req, res) => {
    const { message, history, currentPath } = req.body as {
      message?: unknown;
      history?: unknown;
      currentPath?: unknown;
    };

    const cleanMessage = typeof message === 'string' ? message.trim() : '';
    if (!cleanMessage) {
      res.status(400).json({ error: 'Please enter a message for the TRS AI Assistant.' });
      return;
    }
    if (cleanMessage.length > 1000) {
      res.status(400).json({ error: 'Message is too long. Please keep it under 1,000 characters.' });
      return;
    }

    const safeHistory: AssistantHistoryItem[] = Array.isArray(history)
      ? history
          .slice(-10)
          .filter(
            (item): item is AssistantHistoryItem =>
              Boolean(item) &&
              typeof item === 'object' &&
              ((item as AssistantHistoryItem).role === 'user' ||
                (item as AssistantHistoryItem).role === 'assistant') &&
              typeof (item as AssistantHistoryItem).text === 'string'
          )
          .map((item) => ({
            role: item.role,
            text: item.text.slice(0, 800),
          }))
      : [];

    const safePath =
      typeof currentPath === 'string' && currentPath.startsWith('/') ? currentPath.slice(0, 200) : '/';

    try {
      const result = await runFabricConcierge({
        message: cleanMessage,
        history: safeHistory,
        currentPath: safePath,
      });
      res.json(result);
    } catch (err) {
      const rawStatus = Number(
        (err as { status?: number; statusCode?: number })?.status ||
          (err as { statusCode?: number })?.statusCode ||
          0
      );
      const errMsg = err instanceof Error ? err.message : 'Unable to reach TRS AI Assistant right now.';
      const lower = errMsg.toLowerCase();

      if (rawStatus === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
        res.status(429).json({
          error:
            'TRS AI Assistant is experiencing high demand right now. Please try again in a moment or message us on WhatsApp.',
        });
        return;
      }
      if (
        rawStatus === 401 ||
        rawStatus === 403 ||
        lower.includes('api_key_invalid') ||
        lower.includes('permission_denied')
      ) {
        res.status(503).json({
          error:
            'TRS AI Assistant service key needs verification in Settings > Secrets. You can still reach us directly on WhatsApp.',
        });
        return;
      }
      res.status(rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500).json({
        error: errMsg,
      });
    }
  })
);

router.get(
  '/orders/track',
  publicFormLimiter,
  wrap(async (req, res) => {
    const orderNumber =
      typeof req.query.orderNumber === 'string' ? req.query.orderNumber.trim().toUpperCase() : '';
    if (!orderNumber) {
      res.status(400).json({ error: 'Order number is required.' });
      return;
    }
    const order = await OrderModel.findOne({
      order_number: new RegExp(`^${escapeRegex(orderNumber)}$`, 'i'),
    }).lean();

    if (!order) {
      res
        .status(404)
        .json({ error: 'No matching order found. Please verify your order number and contact.' });
      return;
    }

    res.json({
      order: {
        order_number: order.order_number,
        order_status: order.order_status,
        payment_status: order.payment_status,
        payment_method: order.payment_method,
        payment_reference: order.payment_reference || '',
        city: order.city,
        subtotal: order.subtotal,
        discount_amount: order.discount_amount,
        shipping_cost: order.shipping_cost,
        total_amount: order.total_amount,
        created_at: order.created_at,
        items: order.items || [],
      },
    });
  })
);

// ============================================================================
// CUSTOMER ACCOUNT, CART, WISHLIST & ORDERS
// ============================================================================

router.get('/account/profile', requireAuth, (req: AuthedRequest, res: Response) => {
  res.json({ user: req.user });
});

router.put(
  '/account/profile',
  requireAuth,
  wrap(async (req, res) => {
    const { name, phone, address, city, postal_code, marketingOptIn } = req.body as Record<string, unknown>;
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName) {
      res.status(400).json({ error: 'Name is required.' });
      return;
    }
    const updateSet: Record<string, unknown> = {
      name: cleanName,
      phone: typeof phone === 'string' ? phone.trim() : '',
      address: typeof address === 'string' ? address.trim() : '',
      city: typeof city === 'string' ? city.trim() : '',
      postal_code: typeof postal_code === 'string' ? postal_code.trim() : '',
    };
    if (typeof marketingOptIn === 'boolean') {
      updateSet.marketingOptIn = marketingOptIn;
    }
    await UserModel.updateOne(
      { id: req.user!.id },
      { $set: updateSet }
    );
    const updated = await UserModel.findOne({ id: req.user!.id })
      .select({ id: 1, name: 1, email: 1, phone: 1, role: 1, address: 1, city: 1, postal_code: 1, marketingOptIn: 1 })
      .lean();
    res.json({ user: updated });
  })
);

router.put(
  '/account/password',
  requireAuth,
  wrap(async (req, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!currentPassword || newPassword.length < 8) {
      res
        .status(400)
        .json({ error: 'Current password and a new password (min 8 characters) are required.' });
      return;
    }
    const user = await UserModel.findOne({ id: req.user!.id }).select({ password_hash: 1 }).lean();
    if (!user || !verifyPassword(currentPassword, user.password_hash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    await UserModel.updateOne(
      { id: req.user!.id },
      { $set: { password_hash: hashPassword(newPassword) } }
    );
    res.json({ message: 'Password changed successfully.' });
  })
);

router.get(
  '/cart',
  requireAuth,
  wrap(async (req, res) => {
    const cartRows = await CartItemModel.find({ user_id: req.user!.id })
      .sort({ created_at: -1 })
      .lean();
    if (cartRows.length === 0) {
      res.json({ items: [] });
      return;
    }
    const prodIds = cartRows.map((c) => c.product_id);
    const productIds = Array.from(
      new Set(
        (Array.isArray(prodIds) ? prodIds : [])
          .map((x: unknown) => Number(x))
          .filter((n: number) => Number.isFinite(n))
      )
    );
    const prods = (await Promise.all(productIds.map((pid) => ProductModel.findOne({ id: pid }).lean()))).filter((prod): prod is NonNullable<typeof prod> => Boolean(prod));
    const prodMap = new Map(prods.map((p) => [p.id, p]));

    const items = cartRows
      .map((ci) => {
        const p = prodMap.get(ci.product_id);
        if (!p) return null;
        return {
          id: ci.id,
          product_id: ci.product_id,
          quantity: ci.quantity,
          selected_color: ci.selected_color || '',
          selected_size: ci.selected_size || '',
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          price: p.price,
          discount_price: p.discount_price,
          image: Array.isArray(p.images) ? (p.images[0] || '') : '',
          stock_quantity: p.stock_quantity,
          fabric_type: p.fabric_type,
        };
      })
      .filter(Boolean);

    res.json({ items });
  })
);

router.post(
  '/cart',
  requireAuth,
  wrap(async (req, res) => {
    const pid = Number(req.body?.product_id);
    const qty = Math.max(1, Math.min(20, Number(req.body?.quantity || 1)));
    const selected_color = typeof req.body?.selected_color === 'string' ? req.body.selected_color : '';
    const selected_size = typeof req.body?.selected_size === 'string' ? req.body.selected_size : '';

    if (Number.isNaN(pid)) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const prod = await ProductModel.findOne({ id: pid, status: 'active' })
      .select({ id: 1, stock_quantity: 1 })
      .lean();
    if (!prod) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const existing = await CartItemModel.findOne({
      user_id: req.user!.id,
      product_id: pid,
      selected_color,
      selected_size,
    }).lean();

    if (existing) {
      const newQty = Math.min(prod.stock_quantity || 20, existing.quantity + qty);
      await CartItemModel.updateOne({ id: existing.id }, { $set: { quantity: newQty } });
    } else {
      const id = await getNextSequence('cart_items');
      await CartItemModel.create({
        id,
        user_id: req.user!.id,
        product_id: pid,
        quantity: qty,
        selected_color,
        selected_size,
        created_at: nowIso(),
      });
    }

    res.status(201).json({ ok: true });
  })
);

router.post(
  '/cart/sync',
  requireAuth,
  wrap(async (req, res) => {
    const items = req.body?.items;
    if (Array.isArray(items)) {
      for (const item of items) {
        const pid = Number(item?.product_id);
        if (Number.isNaN(pid)) continue;
        const qty = Math.max(1, Math.min(20, Number(item?.quantity || 1)));
        const color = typeof item?.selected_color === 'string' ? item.selected_color : '';
        const size = typeof item?.selected_size === 'string' ? item.selected_size : '';
        const prod = await ProductModel.findOne({ id: pid }).select({ id: 1 }).lean();
        if (!prod) continue;

        const existing = await CartItemModel.findOne({
          user_id: req.user!.id,
          product_id: pid,
          selected_color: color,
          selected_size: size,
        }).lean();

        if (existing) {
          await CartItemModel.updateOne(
            { id: existing.id },
            { $set: { quantity: existing.quantity + qty } }
          );
        } else {
          const id = await getNextSequence('cart_items');
          await CartItemModel.create({
            id,
            user_id: req.user!.id,
            product_id: pid,
            quantity: qty,
            selected_color: color,
            selected_size: size,
            created_at: nowIso(),
          });
        }
      }
    }
    res.json({ ok: true });
  })
);

router.put(
  '/cart/:id',
  requireAuth,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const qty = Number(req.body?.quantity);
    if (Number.isNaN(id)) {
      res.json({ ok: true });
      return;
    }
    if (qty <= 0) {
      await CartItemModel.deleteOne({ id, user_id: req.user!.id });
    } else {
      await CartItemModel.updateOne(
        { id, user_id: req.user!.id },
        { $set: { quantity: Math.min(20, qty) } }
      );
    }
    res.json({ ok: true });
  })
);

router.delete(
  '/cart/:id',
  requireAuth,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isNaN(id)) {
      await CartItemModel.deleteOne({ id, user_id: req.user!.id });
    }
    res.json({ ok: true });
  })
);

router.get(
  '/wishlist',
  requireAuth,
  wrap(async (req, res) => {
    const rows = await WishlistItemModel.find({ user_id: req.user!.id })
      .sort({ created_at: -1 })
      .lean();
    if (rows.length === 0) {
      res.json({ products: [] });
      return;
    }
    const orderIds = rows.map((w) => w.product_id);
    const wishlistPids = Array.from(new Set((Array.isArray(orderIds) ? orderIds : []).map((x: unknown) => Number(x)).filter((n: number) => Number.isFinite(n)))); const prods = (await Promise.all(wishlistPids.map((pid) => ProductModel.findOne({ id: pid }).lean()))).filter((prod): prod is NonNullable<typeof prod> => Boolean(prod));
    const prodMap = new Map<number, ProductDoc>(prods.map((p) => [p.id, p]));
    const orderedProds: ProductDoc[] = orderIds
      .map((pid) => prodMap.get(pid))
      .filter((p): p is ProductDoc => p !== undefined);
    res.json({ products: await hydrateProducts(orderedProds, false) });
  })
);

router.post(
  '/wishlist/toggle',
  requireAuth,
  wrap(async (req, res) => {
    const pid = Number(req.body?.product_id);
    if (Number.isNaN(pid)) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const existing = await WishlistItemModel.findOne({
      user_id: req.user!.id,
      product_id: pid,
    }).lean();

    if (existing) {
      await WishlistItemModel.deleteOne({ id: existing.id });
      res.json({ wishlisted: false });
    } else {
      const prod = await ProductModel.findOne({ id: pid }).select({ id: 1 }).lean();
      if (!prod) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      const id = await getNextSequence('wishlist_items');
      await WishlistItemModel.create({
        id,
        user_id: req.user!.id,
        product_id: pid,
        created_at: nowIso(),
      });
      res.json({ wishlisted: true });
    }
  })
);

router.post('/orders/receipt-upload', orderLimiter, (req: Request, res: Response) => {
  upload.single('receipt')(req, res, (err) => {
    if (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Receipt upload failed.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'Please select a JPG, PNG, or WebP payment receipt image.' });
      return;
    }
    res.status(201).json({ url: `/uploads/${req.file.filename}` });
  });
});

router.post(
  '/orders',
  orderLimiter,
  optionalAuth,
  wrap(async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const customer_name = typeof b.customer_name === 'string' ? b.customer_name.trim() : '';
    const customer_email = typeof b.customer_email === 'string' ? b.customer_email.trim().toLowerCase() : '';
    const customer_phone = typeof b.customer_phone === 'string' ? b.customer_phone.trim() : '';
    const shipping_address = typeof b.shipping_address === 'string' ? b.shipping_address.trim() : '';
    const city = typeof b.city === 'string' ? b.city.trim() : '';
    const postal_code = typeof b.postal_code === 'string' ? b.postal_code.trim() : '';
    const notes = typeof b.notes === 'string' ? b.notes.trim() : '';
    const payment_method = typeof b.payment_method === 'string' ? b.payment_method : 'cod';
    const payment_reference = typeof b.payment_reference === 'string' ? b.payment_reference.trim().slice(0, 120) : '';
    const payment_receipt_url = typeof b.payment_receipt_url === 'string' ? b.payment_receipt_url.trim() : '';
    const coupon_code = typeof b.coupon_code === 'string' ? b.coupon_code.trim() : '';
    const items = b.items;

    if (!customer_name || !customer_email || !customer_phone || !shipping_address || !city) {
      res.status(400).json({ error: 'Please complete all required shipping details.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }

    // SETTINGS_ALLOWED_PAYMENT_METHODS
    const storeSettings = await getSettingsMap();
    const allowedMethods = new Set<string>();
    if (storeSettings.cod_enabled !== 'false') allowedMethods.add('cod');
    if (storeSettings.bank_transfer_enabled === 'true') allowedMethods.add('bank_transfer');
    if (storeSettings.jazzcash_enabled === 'true') allowedMethods.add('jazzcash_easypaisa');
    if (storeSettings.card_gateway_enabled === 'true') allowedMethods.add('card_gateway');
    if (allowedMethods.size === 0) allowedMethods.add('cod');
    const method = (allowedMethods.has(payment_method) ? payment_method : 'cod') as
      | 'cod'
      | 'bank_transfer'
      | 'jazzcash_easypaisa'
      | 'card_gateway';
    const safeReceiptUrl =
      payment_receipt_url && payment_receipt_url.startsWith('/uploads/') && isSafeUrl(payment_receipt_url)
        ? payment_receipt_url
        : '';

    const orderId = await getNextSequence('orders');
    const decremented: { productId: number; qty: number }[] = [];
    const resolvedItems: OrderItemSubdoc[] = [];
    let subtotal = 0;

    try {
      for (const rawItem of items) {
        const pid = Number((rawItem as { product_id?: unknown })?.product_id);
        const qty = Math.max(1, Number((rawItem as { quantity?: unknown })?.quantity || 1));
        if (Number.isNaN(pid)) {
          throw new Error('INVALID_PRODUCT');
        }

        // Safe stock check + conditional decrement (avoids $gte operator casting issues)
        const currentProd = await ProductModel.findOne({ id: pid, status: 'active' }).lean();
        if (!currentProd) {
          throw new Error('PRODUCT_UNAVAILABLE');
        }
        const currentStock = Number(currentProd.stock_quantity ?? 0);
        if (!Number.isFinite(currentStock) || currentStock < qty) {
          throw new Error(`LOW_STOCK:${Math.max(0, currentStock)}:${currentProd.name}`);
        }
        const updatedProd = await ProductModel.findOneAndUpdate(
          { id: pid },
          { $inc: { stock_quantity: -qty }, $set: { updated_at: nowIso() } },
          { returnDocument: 'after' }
        ).lean();

        if (!updatedProd) {
          const check = await ProductModel.findOne({ id: pid }).select({ name: 1, status: 1, stock_quantity: 1 }).lean();
          if (!check || check.status !== 'active') {
            throw new Error('PRODUCT_UNAVAILABLE');
          }
          throw new Error(`LOW_STOCK:${check.stock_quantity}:${check.name}`);
        }

        decremented.push({ productId: pid, qty });

        const unitPrice =
          updatedProd.discount_price !== null && updatedProd.discount_price > 0
            ? updatedProd.discount_price
            : updatedProd.price;
        const lineTotal = unitPrice * qty;
        subtotal += lineTotal;

        resolvedItems.push({
          id: await getNextSequence('order_items'),
          order_id: orderId,
          product_id: pid,
          product_name: updatedProd.name,
          product_image: updatedProd.images[0] || '',
          sku: updatedProd.sku,
          free_shipping: Boolean(updatedProd.free_shipping),
          selected_color: String((rawItem as { selected_color?: unknown })?.selected_color || ''),
          selected_size: String((rawItem as { selected_size?: unknown })?.selected_size || ''),
          unit_price: unitPrice,
          quantity: qty,
          line_total: lineTotal,
        });
      }

      let discountAmount = 0;
      let appliedCouponCode = '';
      if (coupon_code) {
        const cleanCode = coupon_code.toUpperCase();
        const coupon = await CouponModel.findOne({ code: cleanCode, is_active: true }).lean();
        if (
          coupon &&
          coupon.used_count < coupon.max_uses &&
          subtotal >= coupon.min_order_amount &&
          (!coupon.expires_at || coupon.expires_at >= new Date().toISOString().slice(0, 10))
        ) {
          discountAmount =
            coupon.discount_type === 'percentage'
              ? Math.round((subtotal * coupon.discount_value) / 100)
              : Math.min(subtotal, coupon.discount_value);
          appliedCouponCode = cleanCode;
        }
      }

      const settings = await getSettingsMap();
      const stdFee = Number(settings.standard_shipping_fee || 250);
      const allItemsFreeShipping = resolvedItems.length > 0 && resolvedItems.every((it) => Boolean((it as { free_shipping?: boolean }).free_shipping));
      const shippingCost = allItemsFreeShipping ? 0 : stdFee;
      const totalAmount = Math.max(0, subtotal - discountAmount + shippingCost);

      const orderNumber = `TRS-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
            const now = nowIso();

      const createdOrder = await OrderModel.create({
        id: orderId,
        order_number: orderNumber,
        user_id: req.user?.id ?? null,
        customer_name,
        customer_email,
        customer_phone,
        shipping_address,
        city,
        postal_code,
        ...(notes ? ({ notes } as any) : {}),
        payment_method: method,
        payment_status: 'pending',
        order_status: 'pending',
        subtotal,
        discount_amount: discountAmount,
        shipping_cost: shippingCost,
        total_amount: totalAmount,
        coupon_code: appliedCouponCode,        payment_reference,
        payment_receipt_url: safeReceiptUrl,
        items: resolvedItems,
        created_at: now,
        updated_at: now,
      });

      let couponClaimed = false;
      if (appliedCouponCode) {
        const claimed = await CouponModel.findOneAndUpdate(
          {
            code: appliedCouponCode,
            is_active: true,
            $expr: { $lt: ['$used_count', '$max_uses'] },
          },
          { $inc: { used_count: 1 } },
          { new: true }
        );
        couponClaimed = Boolean(claimed);
      }
      if (req.user) {
        await CartItemModel.deleteMany({ user_id: req.user.id });
      }

      void sendOrderConfirmationEmail({
        to: customer_email,
        customerName: customer_name,
        orderNumber,        totalAmount,
        paymentMethod: method,
        city,
        items: resolvedItems,
        bankDetails: settings.bank_account_details,
      });
      void sendAdminNewOrderAlert({
        adminEmail: settings.support_email || process.env.ADMIN_EMAIL || '',
        orderNumber,
        customerName: customer_name,
        customerPhone: customer_phone,
        city,
        totalAmount,
        paymentMethod: method,
      });

      res.status(201).json({ order: createdOrder.toObject(), items: resolvedItems });
    } catch (err) {
      // Compensate any stock decrements if checkout failed mid-way
      for (const dec of decremented) {
        await ProductModel.updateOne(
          { id: dec.productId },
          { $inc: { stock_quantity: dec.qty }, $set: { updated_at: nowIso() } }
        );
      }
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'INVALID_PRODUCT' || msg === 'PRODUCT_UNAVAILABLE') {
        res.status(400).json({ error: 'One or more products in your bag are no longer available.' });
        return;
      }
      if (msg.startsWith('LOW_STOCK:')) {
        const [, avail, pname] = msg.split(':');
        res.status(400).json({ error: `Only ${avail} unit(s) available for ${pname}.` });
        return;
      }
      console.error('[POST /orders failed]', err);
      throw err;
    }
  })
);

router.get(
  '/orders',
  requireAuth,
  wrap(async (req, res) => {
    const orders = await OrderModel.find({ user_id: req.user!.id })
      .sort({ created_at: -1, id: -1 })
      .lean();
    res.json({ orders });
  })
);

router.get(
  '/orders/:id',
  requireAuth,
  wrap(async (req, res) => {
    const orderId = Number(req.params.id);
    if (Number.isNaN(orderId)) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const order = await OrderModel.findOne({ id: orderId }).lean();
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (req.user!.role !== 'admin' && order.user_id !== req.user!.id) {
      res.status(403).json({ error: 'You do not have access to this order.' });
      return;
    }
    res.json({ order });
  })
);

router.post(
  '/orders/:id/cancel',
  requireAuth,
  wrap(async (req, res) => {
    const orderId = Number(req.params.id);
    if (Number.isNaN(orderId)) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const order = await OrderModel.findOne({ id: orderId }).lean();
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (req.user!.role !== 'admin' && order.user_id !== req.user!.id) {
      res.status(403).json({ error: 'You do not have permission to cancel this order.' });
      return;
    }
    if (order.order_status !== 'pending') {
      res.status(400).json({
        error: 'Only pending orders can be cancelled online. Please contact support for assistance.',
      });
      return;
    }

    const updated = await OrderModel.findOneAndUpdate(
      { id: orderId, order_status: 'pending' },
      { $set: { order_status: 'cancelled', updated_at: nowIso() } },
      { new: true }
    ).lean();

    if (!updated) {
      res.status(400).json({ error: 'Order status changed and can no longer be cancelled.' });
      return;
    }

    for (const item of updated.items || []) {
      if (item.product_id) {
        await ProductModel.updateOne(
          { id: item.product_id },
          { $inc: { stock_quantity: item.quantity }, $set: { updated_at: nowIso() } }
        );
      }
    }

    res.json({ ok: true });
  })
);

// ============================================================================
// ADMIN DASHBOARD APIs (ROLE-PROTECTED)
// ============================================================================

router.get(
  '/admin/stats',
  requireAdmin,
  wrap(async (_req, res) => {
    const safe = async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
      try {
        return await fn();
      } catch (err) {
        console.error("[admin/stats sub-query]", err);
        return fallback;
      }
    };

    const [
      salesAgg,
      paidAgg,
      pendingOrders,
      totalCustomers,
      totalProducts,
      totalCategories,
      totalSubcategories,
      lowStockProducts,
      recentOrders,
    ] = await Promise.all([
      safe(
        () =>
          OrderModel.aggregate([
            { $match: { order_status: { $ne: "cancelled" } } },
            { $group: { _id: null, total_sales: { $sum: "$total_amount" }, total_orders: { $sum: 1 } } },
          ]),
        []
      ),
      safe(
        () =>
          OrderModel.aggregate([
            { $match: { payment_status: "paid" } },
            { $group: { _id: null, paid_revenue: { $sum: "$total_amount" } } },
          ]),
        []
      ),
      safe(() => OrderModel.find().select({ order_status: 1 }).lean().then((rows: any[]) => rows.filter((r) => ['pending', 'confirmed', 'processing'].includes(String(r.order_status || '').toLowerCase())).length), 0),
      safe(() => UserModel.countDocuments({ role: "customer" }), 0),
      safe(() => ProductModel.countDocuments(), 0),
      safe(() => CategoryModel.countDocuments(), 0),
      safe(() => SubcategoryModel.countDocuments(), 0),
      safe(
        () =>
          ProductModel.find().select({ id: 1, name: 1, sku: 1, stock_quantity: 1 }).lean().then((rows: any[]) => rows.filter((r) => Number(r.stock_quantity ?? 0) <= 20)).then((arr: any[]) => arr.sort((a, b) => Number(a.stock_quantity ?? 0) - Number(b.stock_quantity ?? 0))).then((arr: any[]) => arr.slice(0, 10)),
        []
      ),
      safe(() => OrderModel.find().sort({ created_at: -1, id: -1 }).limit(8).lean(), []),
    ]);

    const total_sales = Number(salesAgg[0]?.total_sales ?? 0);
    const total_orders = Number(salesAgg[0]?.total_orders ?? 0);
    const paid_revenue = Number(paidAgg[0]?.paid_revenue ?? 0);

    res.json({
      total_sales,
      totalRevenue: total_sales,
      revenue: total_sales,
      paid_revenue,
      total_orders,
      totalOrders: total_orders,
      ordersCount: total_orders,
      pending_orders: pendingOrders,
      total_customers: totalCustomers,
      totalCustomers,
      customersCount: totalCustomers,
      total_products: totalProducts,
      totalProducts,
      productsCount: totalProducts,
      total_categories: totalCategories,
      total_subcategories: totalSubcategories,
      low_stock_products: lowStockProducts,
      recent_orders: recentOrders,
    });
  })
);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

function validateProductImages(images: unknown): string | null {
  if (!Array.isArray(images)) return 'images must be an array';
  if (images.length > 8) return 'Too many images (max 8)';
  for (const img of images) {
    if (typeof img !== 'string' || img.startsWith('data:') || img.length > 2048) {
      return 'Images must be HTTPS URLs (max 8, no base64)';
    }
    try {
      const parsed = new URL(img);
      if (parsed.protocol !== 'https:') return 'Only HTTPS image URLs are allowed';
    } catch {
      return 'Invalid image URL';
    }
  }
  return null;
}

router.post('/admin/upload', requireAdmin, (req: Request, res: Response) => {
  memoryUpload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Image upload failed.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided.' });
    }
    if (!req.file.mimetype.startsWith('image/')) {
      return res.status(400).json({ error: 'Only image files are allowed.' });
    }
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'trs-textiles/products', resource_type: 'image' },
      (uploadErr, result) => {
        if (uploadErr || !result?.secure_url) {
          return res.status(502).json({ error: 'Cloudinary upload failed.' });
        }
        return res.status(201).json({ url: result.secure_url });
      }
    );
    stream.end(req.file.buffer);
  });
});

// Admin Products CRUD
router.get(
  '/admin/products',
  requireAdmin,
  wrap(async (_req, res) => {
    const rows = await ProductModel.find().sort({ created_at: -1, id: -1 }).lean();
    res.json({ products: await hydrateProducts(rows, false) });
  })
);

router.post(
  '/admin/products',
  requireAdmin,
  wrap(async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    const sku = typeof b.sku === 'string' ? b.sku.trim().toUpperCase() : '';
    const price = Number(b.price);
    const discountPrice =
      b.discount_price !== null && b.discount_price !== '' && b.discount_price !== undefined
        ? Number(b.discount_price)
        : null;
    const categoryId = Number(b.category_id);
    const subcategoryId = b.subcategory_id === null || b.subcategory_id === undefined || b.subcategory_id === '' || Number(b.subcategory_id) === 0 ? null : Number(b.subcategory_id);
    const brandId = b.brand_id ? Number(b.brand_id) : null;

    if (!name || !sku || Number.isNaN(price) || price <= 0 || !categoryId) {
      res
        .status(400)
        .json({ error: 'Name, SKU, valid price, main category, and subcategory are required.' });
      return;
    }

    const images = Array.isArray(b.images) ? (b.images as string[]).filter(isSafeUrl) : [];
    const colors = Array.isArray(b.colors)
      ? (b.colors as unknown[]).map((c) => String(c).trim()).filter(Boolean)
      : [];
    const sizes = Array.isArray(b.sizes)
      ? (b.sizes as unknown[]).map((s) => String(s).trim()).filter(Boolean)
      : [];
    const slug = `${toSlug(name)}-${crypto.randomBytes(2).toString('hex')}`;
    const status = (
      ['active', 'draft', 'out_of_stock'].includes(String(b.status)) ? String(b.status) : 'active'
    ) as 'active' | 'draft' | 'out_of_stock';

    try {
      const id = await getNextSequence('products');
      const now = nowIso();
      const created = await ProductModel.create({
        id,
        name,
        slug,
        sku,
        description: String(b.description || '').trim(),
        fabric_type: String(b.fabric_type || '').trim(),
        fabric_details: String(b.fabric_details || '').trim(),
        category_id: categoryId,
        subcategory_id: subcategoryId,
        brand_id: brandId,
        price,
        discount_price: discountPrice,
        colors,
        sizes,
        images,
        stock_quantity: status === 'out_of_stock' ? 0 : Math.max(1, Number(b.stock_quantity || 1)),
        status,
        is_featured: Boolean(b.is_featured),
        is_new_arrival: Boolean(b.is_new_arrival),
        free_shipping: Boolean(b.free_shipping),
        created_at: now,
        updated_at: now,
      });
      res.status(201).json({ product: created.toObject() });
    } catch {
      res.status(409).json({ error: 'Could not save product. Ensure SKU is unique and categories exist.' });
    }
  })
);

router.put(
  '/admin/products/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const b = req.body as Record<string, unknown>;
    const existing = await ProductModel.findOne({ id }).lean();
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const name = typeof b.name === 'string' ? b.name.trim() : '';
    const sku = typeof b.sku === 'string' ? b.sku.trim().toUpperCase() : '';
    const price = Number(b.price);
    const discountPrice =
      b.discount_price !== null && b.discount_price !== '' && b.discount_price !== undefined
        ? Number(b.discount_price)
        : null;
    const images = Array.isArray(b.images) ? (b.images as string[]).filter(isSafeUrl) : [];
    const colors = Array.isArray(b.colors)
      ? (b.colors as unknown[]).map((c) => String(c).trim()).filter(Boolean)
      : [];
    const sizes = Array.isArray(b.sizes)
      ? (b.sizes as unknown[]).map((s) => String(s).trim()).filter(Boolean)
      : [];
    const status = (
      ['active', 'draft', 'out_of_stock'].includes(String(b.status)) ? String(b.status) : 'active'
    ) as 'active' | 'draft' | 'out_of_stock';

    try {
      const updated = await ProductModel.findOneAndUpdate(
        { id },
        {
          $set: {
            name,
            sku,
            description: String(b.description || '').trim(),
            fabric_type: String(b.fabric_type || '').trim(),
            fabric_details: String(b.fabric_details || '').trim(),
            category_id: Number(b.category_id),
            subcategory_id: b.subcategory_id === null || b.subcategory_id === undefined || b.subcategory_id === '' || Number(b.subcategory_id) === 0 ? null : Number(b.subcategory_id),
            brand_id: b.brand_id ? Number(b.brand_id) : null,
            price,
            discount_price: discountPrice,
            colors,
            sizes,
            images,
            stock_quantity: status === 'out_of_stock' ? 0 : Math.max(1, Number(b.stock_quantity || 1)),
            status,
            is_featured: Boolean(b.is_featured),
            is_new_arrival: Boolean(b.is_new_arrival),
            free_shipping: Boolean(b.free_shipping),
            updated_at: nowIso(),
          },
        },
        { new: true }
      ).lean();
      res.json({ product: updated });
    } catch {
      res.status(409).json({ error: 'Could not update product. Check that SKU is unique.' });
    }
  })
);

router.patch(
  '/admin/inventory/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const rawStock = Number(req.body?.stock_quantity);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    if (!Number.isFinite(rawStock) || rawStock < 0) {
      res.status(400).json({ error: 'Invalid stock_quantity value.' });
      return;
    }
    const stock = Math.floor(rawStock);
    const requestedStatus = String(req.body?.status || '');
    const status = ['active', 'draft', 'out_of_stock'].includes(requestedStatus)
      ? requestedStatus
      : stock === 0
        ? 'out_of_stock'
        : 'active';
    const result = await ProductModel.updateOne(
      { id },
      { $set: { stock_quantity: stock, status, updated_at: nowIso() } }
    );
    if (result.matchedCount === 0) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ ok: true, id, stock_quantity: stock, status });
  })
);

router.delete(
  '/admin/products/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isNaN(id)) {
      await Promise.all([
        ProductModel.deleteOne({ id }),
        CartItemModel.deleteMany({ product_id: id }),
        WishlistItemModel.deleteMany({ product_id: id }),
        ReviewModel.deleteMany({ product_id: id }),
      ]);
    }
    res.json({ ok: true });
  })
);

// Admin Categories CRUD
router.get(
  '/admin/categories',
  requireAdmin,
  wrap(async (_req, res) => {
    res.json({ categories: await getCategoriesWithSubs(true) });
  })
);

router.post(
  '/admin/categories',
  requireAdmin,
  wrap(async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const image_url = typeof b.image_url === 'string' && isSafeUrl(b.image_url) ? b.image_url.trim() : '';
    try {
      const id = await getNextSequence('categories');
      await CategoryModel.create({
        id,
        name,
        slug: toSlug(name),
        description: String(b.description || '').trim(),
        image_url,
        sort_order: Number(b.sort_order ?? 10),
        is_active: b.is_active !== false,
        created_at: nowIso(),
      });
      res.status(201).json({ id });
    } catch {
      res.status(409).json({ error: 'A category with that name already exists.' });
    }
  })
);

router.put(
  '/admin/categories/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const b = req.body as Record<string, unknown>;
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const image_url = typeof b.image_url === 'string' && isSafeUrl(b.image_url) ? b.image_url.trim() : '';
    await CategoryModel.updateOne(
      { id },
      {
        $set: {
          name,
          description: String(b.description || '').trim(),
          image_url,
          sort_order: Number(b.sort_order || 0),
          is_active: Boolean(b.is_active),
        },
      }
    );
    res.json({ ok: true });
  })
);

router.patch(
  '/admin/categories/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const b = req.body as Record<string, unknown>;
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const image_url = typeof b.image_url === 'string' && isSafeUrl(b.image_url) ? b.image_url.trim() : '';
    await CategoryModel.updateOne(
      { id },
      {
        $set: {
          name,
          description: String(b.description || '').trim(),
          image_url,
          sort_order: Number(b.sort_order || 0),
          is_active: Boolean(b.is_active),
        },
      }
    );
    res.json({ ok: true });
  })
);

router.delete(
  '/admin/categories/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const prodCount = await ProductModel.countDocuments({ category_id: id });
    if (prodCount > 0) {
      res.status(409).json({
        error: `Cannot delete category with ${prodCount} assigned products. Reassign products first.`,
      });
      return;
    }
    await Promise.all([
      CategoryModel.deleteOne({ id }),
      SubcategoryModel.deleteMany({ category_id: id }),
    ]);
    res.json({ ok: true });
  })
);

// Admin Subcategories CRUD
router.get(
  '/admin/subcategories',
  requireAdmin,
  wrap(async (_req, res) => {
    const [subs, cats, counts] = await Promise.all([
      SubcategoryModel.find().sort({ sort_order: 1, name: 1 }).lean(),
      CategoryModel.find().sort({ sort_order: 1 }).lean(),
      ProductModel.aggregate<{ _id: number; count: number }>([
        { $group: { _id: '$subcategory_id', count: { $sum: 1 } } },
      ]),
    ]);
    const catMap = new Map(cats.map((c) => [c.id, c]));
    const countMap = new Map(counts.map((c) => [Number(c._id), Number(c.count)]));

    const enriched = subs
      .map((s) => ({
        ...s,
        category_name: catMap.get(s.category_id)?.name || '',
        cat_sort: catMap.get(s.category_id)?.sort_order ?? 99,
        product_count: countMap.get(s.id) || 0,
      }))
      .sort((a, b) => a.cat_sort - b.cat_sort || a.sort_order - b.sort_order || a.name.localeCompare(b.name));

    res.json({ subcategories: enriched });
  })
);

router.post(
  '/admin/subcategories',
  requireAdmin,
  wrap(async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const categoryId = Number(b.category_id);
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    if (!categoryId || !name) {
      res.status(400).json({ error: 'Parent category and subcategory name are required.' });
      return;
    }
    const cat = await CategoryModel.findOne({ id: categoryId }).select({ slug: 1 }).lean();
    if (!cat) {
      res.status(404).json({ error: 'Parent category not found.' });
      return;
    }
    const image_url = typeof b.image_url === 'string' && isSafeUrl(b.image_url) ? b.image_url.trim() : '';
    const slug = `${cat.slug}-${toSlug(name)}`;
    try {
      const id = await getNextSequence('subcategories');
      await SubcategoryModel.create({
        id,
        category_id: categoryId,
        name,
        slug,
        description: String(b.description || '').trim(),
        image_url,
        sort_order: Number(b.sort_order ?? 20),
        is_active: b.is_active !== false,
        created_at: nowIso(),
      });
      res.status(201).json({ id, slug });
    } catch {
      res.status(409).json({ error: 'That fabric subcategory already exists under this category.' });
    }
  })
);

router.put(
  '/admin/subcategories/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const b = req.body as Record<string, unknown>;
    const image_url = typeof b.image_url === 'string' && isSafeUrl(b.image_url) ? b.image_url.trim() : '';
    await SubcategoryModel.updateOne(
      { id },
      {
        $set: {
          category_id: Number(b.category_id),
          name: String(b.name || '').trim(),
          description: String(b.description || '').trim(),
          image_url,
          sort_order: Number(b.sort_order || 0),
          is_active: Boolean(b.is_active),
        },
      }
    );
    res.json({ ok: true });
  })
);

router.patch(
  '/admin/subcategories/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const b = req.body as Record<string, unknown>;
    const image_url = typeof b.image_url === 'string' && isSafeUrl(b.image_url) ? b.image_url.trim() : '';
    await SubcategoryModel.updateOne(
      { id },
      {
        $set: {
          category_id: Number(b.category_id),
          name: String(b.name || '').trim(),
          description: String(b.description || '').trim(),
          image_url,
          sort_order: Number(b.sort_order || 0),
          is_active: Boolean(b.is_active),
        },
      }
    );
    res.json({ ok: true });
  })
);

router.delete(
  '/admin/subcategories/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const prodCount = await ProductModel.countDocuments({ subcategory_id: id });
    if (prodCount > 0) {
      res.status(409).json({ error: `Cannot delete subcategory with ${prodCount} assigned products.` });
      return;
    }
    await SubcategoryModel.deleteOne({ id });
    res.json({ ok: true });
  })
);

// Admin Brands CRUD
router.get(
  '/admin/brands',
  requireAdmin,
  wrap(async (_req, res) => {
    const [brands, counts] = await Promise.all([
      BrandModel.find().sort({ name: 1 }).lean(),
      ProductModel.aggregate<{ _id: number; count: number }>([
        { $match: { brand_id: { $ne: null } } },
        { $group: { _id: '$brand_id', count: { $sum: 1 } } },
      ]),
    ]);
    const countMap = new Map(counts.map((c) => [Number(c._id), Number(c.count)]));
    res.json({
      brands: brands.map((b) => ({ ...b, product_count: countMap.get(b.id) || 0 })),
    });
  })
);

router.post(
  '/admin/brands',
  requireAdmin,
  wrap(async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Brand name is required.' });
      return;
    }
    try {
      const id = await getNextSequence('brands');
      await BrandModel.create({
        id,
        name,
        slug: toSlug(name),
        description: String(req.body?.description || '').trim(),
        is_active: req.body?.is_active !== false,
        created_at: nowIso(),
      });
      res.status(201).json({ id });
    } catch {
      res.status(409).json({ error: 'Brand already exists.' });
    }
  })
);

router.put(
  '/admin/brands/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    await BrandModel.updateOne(
      { id },
      {
        $set: {
          name: String(req.body?.name || '').trim(),
          description: String(req.body?.description || '').trim(),
          is_active: Boolean(req.body?.is_active),
        },
      }
    );
    res.json({ ok: true });
  })
);

router.delete(
  '/admin/brands/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    await Promise.all([
      BrandModel.deleteOne({ id }),
      ProductModel.updateMany({ brand_id: id }, { $set: { brand_id: null } }),
    ]);
    res.json({ ok: true });
  })
);

// Admin Orders & Payments
router.get(
  '/admin/orders/export',
  requireAdmin,
  wrap(async (req, res) => {
    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const orders =
      status && (validStatuses as readonly string[]).includes(status)
        ? await OrderModel.find({ order_status: status } as Record<string, unknown>).sort({ id: -1 }).limit(2000).lean()
        : await OrderModel.find().sort({ id: -1 }).limit(2000).lean();
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    const headers = [
      'Order Number',
      'Customer Name',
      'Email',
      'Phone',
      'City',
      'Payment Method',
      'Payment Status',
      'Order Status',      'Total Amount',
      'Receipt URL',
      'Created At',
    ];

    const rows = orders.map((o) =>
      [
        o.order_number,
        o.customer_name,
        o.customer_email,
        o.customer_phone,
        o.city,
        o.payment_method,
        o.payment_status,
        o.order_status,        o.total_amount,
        o.payment_receipt_url || '',
        o.created_at || '',
      ]
        .map(esc)
        .join(',')
    );

    const csv = [headers.map(esc).join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="trs-orders.csv"');
    res.send('\uFEFF' + csv);
  })
);

router.get(
  '/admin/orders',
  requireAdmin,
  wrap(async (_req, res) => {
    const orders = await OrderModel.find().sort({ created_at: -1, id: -1 }).lean();
    res.json({ orders });
  })
);

router.patch(
  '/admin/orders/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await OrderModel.findOne({ id }).lean();
    if (!existing) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const validOrderStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    const validPaymentStatuses = ['pending', 'paid', 'failed', 'refunded'];
    const prevStatus = existing.order_status;
    const reqOrderStatus = typeof req.body?.order_status === 'string' ? req.body.order_status : '';
    const reqPaymentStatus = typeof req.body?.payment_status === 'string' ? req.body.payment_status : '';

    const nextOrderStatus = (
      validOrderStatuses.includes(reqOrderStatus) ? reqOrderStatus : prevStatus
    ) as typeof existing.order_status;
    const nextPaymentStatus = (
      validPaymentStatuses.includes(reqPaymentStatus) ? reqPaymentStatus : existing.payment_status
    ) as typeof existing.payment_status;
    if (prevStatus !== 'cancelled' && nextOrderStatus === 'cancelled') {
      for (const item of existing.items || []) {
        if (item.product_id) {
          await ProductModel.updateOne(
            { id: item.product_id },
            { $inc: { stock_quantity: item.quantity }, $set: { updated_at: nowIso() } }
          );
        }
      }
    } else if (prevStatus === 'cancelled' && nextOrderStatus !== 'cancelled') {
      for (const item of existing.items || []) {
        if (item.product_id) {
          const p = await ProductModel.findOne({ id: item.product_id }).select({ stock_quantity: 1 }).lean();
          if (p) {
            await ProductModel.updateOne(
              { id: item.product_id },
              { $set: { stock_quantity: Math.max(0, p.stock_quantity - item.quantity), updated_at: nowIso() } }
            );
          }
        }
      }
    }

    await OrderModel.updateOne(
      { id },
      {
        $set: {
          order_status: nextOrderStatus,
          payment_status: nextPaymentStatus,          updated_at: nowIso(),
        },
      }
    );

    if (prevStatus !== nextOrderStatus && existing.customer_email) {
      void sendOrderStatusUpdateEmail({
        to: existing.customer_email,
        customerName: existing.customer_name || 'Customer',
        orderNumber: existing.order_number,
        orderStatus: nextOrderStatus,      });
    }

    res.json({ ok: true });
  })
);
router.delete(
  '/admin/orders/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid order id.' });
      return;
    }
    const existing = await OrderModel.findOne({ id }).lean();
    if (!existing) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (existing.order_status !== 'cancelled') {
      for (const item of existing.items || []) {
        if (item.product_id) {
          await ProductModel.updateOne(
            { id: item.product_id },
            { $inc: { stock_quantity: item.quantity }, $set: { updated_at: nowIso() } }
          );
        }
      }
    }
    await OrderModel.deleteOne({ id });
    res.json({ ok: true });
  })
);

// Admin Customers
router.get(
  '/admin/customers',
  requireAdmin,
  wrap(async (_req, res) => {
    const [users, orders] = await Promise.all([
      UserModel.find({ role: 'customer' })
        .sort({ created_at: -1, id: -1 })
        .select({
          id: 1,
          name: 1,
          email: 1,
          phone: 1,
          city: 1,
          address: 1,
          notes: 1,
          customer_type: 1,
          is_active: 1,
          created_at: 1,
        })
        .lean(),
      OrderModel.find({})
        .sort({ created_at: -1, id: -1 })
        .select({
          id: 1,
          order_number: 1,
          user_id: 1,
          customer_name: 1,
          customer_email: 1,
          customer_phone: 1,
          shipping_city: 1,
          shipping_address: 1,
          payment_method: 1,
          order_status: 1,
          total_amount: 1,
          created_at: 1,
        })
        .lean(),
    ]);

    const normEmail = (v: unknown) => String(v || '').trim().toLowerCase();
    const normPhone = (v: unknown) => String(v || '').replace(/[^0-9]/g, '');

    type CustomerRecord = {
      id: number | string;
      name: string;
      email: string;
      phone: string;
      city: string;
      address: string;
      notes: string;
      customer_type: 'REGISTERED' | 'GUEST' | 'VIP' | 'COD';
      is_active: boolean;
      created_at: string | Date;
      order_count: number;
      total_spent: number;
      payment_methods: string[];
      recent_orders: Array<{
        id: number | string;
        order_number?: string;
        total_amount: number;
        order_status: string;
        payment_method?: string;
        created_at: string | Date;
      }>;
    };

    const byKey = new Map<string, CustomerRecord>();
    const userIdToKey = new Map<number, string>();

    const makeKey = (email?: string, phone?: string, fallback?: string) => {
      if (email) return `email:${email}`;
      if (phone) return `phone:${phone}`;
      return fallback || `anon:${Math.random()}`;
    };

    for (const u of users as any[]) {
      const email = normEmail(u.email);
      const phone = normPhone(u.phone);
      const key = makeKey(email, phone, `user:${u.id}`);

      const rawType = String(u.customer_type || '').toUpperCase();
      const customer_type: CustomerRecord['customer_type'] =
        rawType === 'VIP' || rawType === 'COD' || rawType === 'GUEST' ? rawType : 'REGISTERED';

      const rec: CustomerRecord = {
        id: u.id,
        name: String(u.name || 'Customer').trim() || 'Customer',
        email,
        phone: String(u.phone || '').trim(),
        city: String(u.city || '').trim(),
        address: String(u.address || '').trim(),
        notes: String(u.notes || '').trim(),
        customer_type,
        is_active: u.is_active !== false,
        created_at: u.created_at || new Date().toISOString(),
        order_count: 0,
        total_spent: 0,
        payment_methods: [],
        recent_orders: [],
      };

      byKey.set(key, rec);
      if (email) byKey.set(`email:${email}`, rec);
      if (phone) byKey.set(`phone:${phone}`, rec);
      if (typeof u.id === 'number') userIdToKey.set(u.id, key);
    }

    for (const o of orders as any[]) {
      const email = normEmail(o.customer_email);
      const phone = normPhone(o.customer_phone);
      const uid = typeof o.user_id === 'number' ? o.user_id : null;

      let rec =
        (uid !== null ? byKey.get(userIdToKey.get(uid) || '') : undefined) ||
        (email ? byKey.get(`email:${email}`) : undefined) ||
        (phone ? byKey.get(`phone:${phone}`) : undefined);

      if (!rec) {
        const key = makeKey(email, phone, `guest-order:${o.id}`);
        const isCod = String(o.payment_method || '').toLowerCase().includes('cod');
        rec = {
          id: `guest-${o.id}`,
          name: String(o.customer_name || 'Guest Buyer').trim() || 'Guest Buyer',
          email,
          phone: String(o.customer_phone || '').trim(),
          city: String(o.shipping_city || '').trim(),
          address: String(o.shipping_address || '').trim(),
          notes: '',
          customer_type: isCod ? 'COD' : 'GUEST',
          is_active: true,
          created_at: o.created_at || new Date().toISOString(),
          order_count: 0,
          total_spent: 0,
          payment_methods: [],
          recent_orders: [],
        };
        byKey.set(key, rec);
        if (email) byKey.set(`email:${email}`, rec);
        if (phone) byKey.set(`phone:${phone}`, rec);
      } else {
        if (!rec.city && o.shipping_city) rec.city = String(o.shipping_city).trim();
        if (!rec.address && o.shipping_address) rec.address = String(o.shipping_address).trim();
        if (!rec.phone && o.customer_phone) rec.phone = String(o.customer_phone).trim();
      }

      rec.order_count += 1;
      const status = String(o.order_status || '').toLowerCase();
      const amount = Number(o.total_amount || 0);
      if (status !== 'cancelled') {
        rec.total_spent += Number.isFinite(amount) ? amount : 0;
      }
      const pm = String(o.payment_method || '').trim();
      if (pm && !rec.payment_methods.includes(pm)) {
        rec.payment_methods.push(pm);
      }
      if (rec.recent_orders.length < 5) {
        rec.recent_orders.push({
          id: o.id,
          order_number: o.order_number,
          total_amount: amount,
          order_status: o.order_status || 'pending',
          payment_method: o.payment_method,
          created_at: o.created_at,
        });
      }
    }

    const uniqueCustomers = Array.from(new Set(byKey.values())).sort((a, b) => {
      if (b.total_spent !== a.total_spent) return b.total_spent - a.total_spent;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    res.json({ customers: uniqueCustomers });
  })
);

router.patch(
  '/admin/customers/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid customer id' });
      return;
    }
    const update: Record<string, unknown> = {};
    if (typeof req.body?.is_active === 'boolean') update.is_active = req.body.is_active;
    if (typeof req.body?.customer_type === 'string') {
      const t = req.body.customer_type.toUpperCase();
      if (['REGISTERED', 'GUEST', 'VIP', 'COD'].includes(t)) update.customer_type = t;
    }
    if (typeof req.body?.notes === 'string') update.notes = req.body.notes.trim();
    if (typeof req.body?.city === 'string') update.city = req.body.city.trim();
    if (typeof req.body?.address === 'string') update.address = req.body.address.trim();

    await UserModel.updateOne({ id, role: 'customer' }, { $set: update });
    res.json({ ok: true });
  })
);

router.post(
  '/admin/customers',
  requireAdmin,
  wrap(async (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const name = String(b.name || '').trim();
    const contact = String(b.contact || b.email || b.phone || '').trim();
    if (!name || !contact) {
      res.status(400).json({ error: 'Name and email/phone are required' });
      return;
    }

    const isEmail = contact.includes('@');
    const email = isEmail ? contact.toLowerCase() : String(b.email || '').trim().toLowerCase();
    const phone = !isEmail ? contact : String(b.phone || '').trim();
    const city = String(b.city || '').trim();
    const address = String(b.address || '').trim();
    const notes = String(b.notes || '').trim();
    const rawType = String(b.customer_type || 'GUEST').toUpperCase();
    const customer_type = ['VIP', 'COD', 'GUEST', 'REGISTERED'].includes(rawType) ? rawType : 'GUEST';

    const query = email ? { email } : { phone };
    const existing = await UserModel.findOne(query).lean();

    if (existing) {
      await UserModel.updateOne(
        { _id: existing._id },
        {
          $set: {
            name,
            ...(email ? { email } : {}),
            ...(phone ? { phone } : {}),
            city,
            address,
            ...(notes ? ({ notes } as any) : {}),
            customer_type,
            role: (existing as any).role || 'customer',
            is_active: true,
          },
        }
      );
      const updated = await UserModel.findById(existing._id).lean();
      res.status(200).json({ customer: updated });
      return;
    }

    const lastUser = await UserModel.findOne().sort({ id: -1 }).select({ id: 1 }).lean();
    const nextId = Number((lastUser as any)?.id || 0) + 1;

    const created = await UserModel.create({
      id: nextId,
      name,
      email: email || undefined,
      phone: phone || undefined,
      city,
      address,
      ...(notes ? ({ notes } as any) : {}),
      customer_type,
      role: 'customer',
      is_active: true,
    });

    res.status(201).json({ customer: created });
      return;
  })
);

// Admin Coupons & Promotions
router.get(
  '/admin/coupons',
  requireAdmin,
  wrap(async (_req, res) => {
    const coupons = await CouponModel.find().sort({ created_at: -1, id: -1 }).lean();
    res.json({ coupons });
  })
);

router.post(
  '/admin/coupons',
  requireAdmin,
  wrap(async (req, res) => {
    const b = req.body as Record<string, unknown>;
    const cleanCode = String(b.code || '').trim().toUpperCase();
    if (!cleanCode || Number(b.discount_value) <= 0) {
      res.status(400).json({ error: 'Valid coupon code and positive discount value are required.' });
      return;
    }
    try {
      const id = await getNextSequence('coupons');
      await CouponModel.create({
        id,
        code: cleanCode,
        description: String(b.description || '').trim(),
        discount_type: b.discount_type === 'fixed' ? 'fixed' : 'percentage',
        discount_value: Number(b.discount_value),
        min_order_amount: Number(b.min_order_amount || 0),
        max_uses: Number(b.max_uses || 500),
        used_count: 0,
        expires_at: String(b.expires_at || ''),
        is_active: b.is_active !== false,
        created_at: nowIso(),
      });
      res.status(201).json({ id });
    } catch {
      res.status(409).json({ error: 'Coupon code already exists.' });
    }
  })
);

router.put(
  '/admin/coupons/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const b = req.body as Record<string, unknown>;
    await CouponModel.updateOne(
      { id },
      {
        $set: {
          description: String(b.description || '').trim(),
          discount_type: b.discount_type === 'fixed' ? 'fixed' : 'percentage',
          discount_value: Number(b.discount_value),
          min_order_amount: Number(b.min_order_amount || 0),
          max_uses: Number(b.max_uses || 500),
          expires_at: String(b.expires_at || ''),
          is_active: Boolean(b.is_active),
        },
      }
    );
    res.json({ ok: true });
  })
);

router.delete(
  '/admin/coupons/:id',
  requireAdmin,
  wrap(async (req, res) => {
    await CouponModel.deleteOne({ id: Number(req.params.id) });
    res.json({ ok: true });
  })
);

// Admin Banners & Sliders
router.get(
  '/admin/banners',
  requireAdmin,
  wrap(async (_req, res) => {
    const banners = await BannerModel.find().sort({ sort_order: 1, id: -1 }).lean();
    res.json({ banners });
  })
);

router.post(
  '/admin/banners',
  requireAdmin,
  wrap(async (req, res) => {
    const b = req.body as Record<string, unknown>;
    if (!String(b.title || '').trim() || !isSafeUrl(String(b.image_url || ''))) {
      res.status(400).json({ error: 'Banner title and a valid image URL are required.' });
      return;
    }
    const safeCta = isSafeUrl(String(b.cta_link || '/products'))
      ? String(b.cta_link || '/products')
      : '/products';
    const id = await getNextSequence('banners');
    await BannerModel.create({
      id,
      mobile_image_url: isSafeUrl(String(b.mobile_image_url || '').trim()) ? String(b.mobile_image_url || '').trim() : '',
      title: String(b.title).trim(),
      subtitle: String(b.subtitle || '').trim(),
      badge_text: String(b.badge_text || '').trim(),
      cta_text: String(b.cta_text || 'Shop Now').trim(),
      cta_link: safeCta,
      image_url: String(b.image_url).trim(),
      sort_order: Number(b.sort_order || 1),
      is_active: b.is_active !== false,
      created_at: nowIso(),
    });
    routeCache.delete('storefront:raw:v1'); routeCache.delete('storefront:raw:v2'); routeCache.delete('storefront:raw:v4');
    res.status(201).json({ id });
  })
);

router.put(
  '/admin/banners/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const b = req.body as Record<string, unknown>;
    if (!String(b.title || '').trim() || !isSafeUrl(String(b.image_url || ''))) {
      res.status(400).json({ error: 'Banner title and valid image URL are required.' });
      return;
    }
    const safeCta = isSafeUrl(String(b.cta_link || '/products'))
      ? String(b.cta_link || '/products')
      : '/products';
    await BannerModel.updateOne(
      { id: Number(req.params.id) },
      {
        $set: {
          mobile_image_url: isSafeUrl(String(b.mobile_image_url || '').trim()) ? String(b.mobile_image_url || '').trim() : '',
          title: String(b.title).trim(),
          subtitle: String(b.subtitle || '').trim(),
          badge_text: String(b.badge_text || '').trim(),
          cta_text: String(b.cta_text || 'Shop Now').trim(),
          cta_link: safeCta,
          image_url: String(b.image_url).trim(),
          sort_order: Number(b.sort_order || 1),
          is_active: Boolean(b.is_active),
        },
      }
    );
    routeCache.delete('storefront:raw:v1'); routeCache.delete('storefront:raw:v2'); routeCache.delete('storefront:raw:v4');
    res.json({ ok: true });
  })
);

router.delete(
  '/admin/banners/:id',
  requireAdmin,
  wrap(async (req, res) => {
    await BannerModel.deleteOne({ id: Number(req.params.id) });
    routeCache.delete('storefront:raw:v1'); routeCache.delete('storefront:raw:v2'); routeCache.delete('storefront:raw:v4');
    res.json({ ok: true });
  })
);

// Admin Reviews
router.get(
  '/admin/reviews',
  requireAdmin,
  wrap(async (_req, res) => {
    const [reviews, prods] = await Promise.all([
      ReviewModel.find().sort({ created_at: -1, id: -1 }).lean(),
      ProductModel.find().select({ id: 1, name: 1, sku: 1 }).lean(),
    ]);
    const prodMap = new Map(prods.map((p) => [p.id, p]));
    res.json({
      reviews: reviews.map((r) => ({
        ...r,
        product_name: prodMap.get(r.product_id)?.name || '',
        product_sku: prodMap.get(r.product_id)?.sku || '',
      })),
    });
  })
);

const buildReviewFilter = (rawId: string) => {
  const trimmed = String(rawId || '').trim();
  const num = Number(trimmed);
  const clauses: Record<string, unknown>[] = [];
  if (Number.isFinite(num) && String(num) === trimmed) clauses.push({ id: num });
  if (/^[a-fA-F0-9]{24}$/.test(trimmed)) clauses.push({ _id: trimmed });
  if (clauses.length === 0) return null;
  return clauses.length === 1 ? clauses[0] : { $or: clauses };
};

router.patch(
  '/admin/reviews/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const filter = buildReviewFilter(req.params.id);
    if (!filter) {
      res.status(400).json({ error: 'Invalid review id.' });
      return;
    }
    const update: Record<string, unknown> = {};
    if (req.body?.status !== undefined) {
      const status = String(req.body.status);
      if (!['pending', 'approved', 'rejected'].includes(status)) {
        res.status(400).json({ error: 'Invalid review status.' });
        return;
      }
      update.status = status;
    }
    if (req.body?.admin_reply !== undefined) {
      update.admin_reply = String(req.body.admin_reply).trim();
    }
    if (Object.keys(update).length === 0) {
      update.status = 'approved';
    }
    const result = await ReviewModel.updateOne(filter, { $set: update });
    if (!result.matchedCount) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ ok: true });
  })
);

router.delete(
  '/admin/reviews/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const filter = buildReviewFilter(req.params.id);
    if (!filter) {
      res.status(400).json({ error: 'Invalid review id.' });
      return;
    }
    const result = await ReviewModel.deleteOne(filter);
    if (!result.deletedCount) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ ok: true });
  })
);

// Admin Contact Inquiries
router.get(
  '/admin/inquiries',
  requireAdmin,
  wrap(async (_req, res) => {
    const inquiries = await ContactInquiryModel.find().sort({ created_at: -1, id: -1 }).lean();
    res.json({ inquiries });
  })
);

router.patch(
  '/admin/inquiries/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const status = ['new', 'in_progress', 'resolved'].includes(String(req.body?.status))
      ? String(req.body.status)
      : 'in_progress';
    const adminNotes = String(req.body?.admin_notes || '').trim();
    await ContactInquiryModel.updateOne(
      { id: Number(req.params.id) },
      { $set: { status, admin_notes: adminNotes } }
    );
    res.json({ ok: true });
  })
);

router.delete(
  '/admin/inquiries/:id',
  requireAdmin,
  wrap(async (req, res) => {
    await ContactInquiryModel.deleteOne({ id: Number(req.params.id) });
    res.json({ ok: true });
  })
);


router.post(
  '/admin/inquiries/:id/reply',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid inquiry ID' });
      return;
    }
    const inquiry = await ContactInquiryModel.findOne({ id }).lean();
    if (!inquiry) {
      res.status(404).json({ error: 'Inquiry not found' });
      return;
    }
    const subject = String(req.body?.subject || `Re: ${inquiry.subject || 'Your Inquiry'} | TRS TEXTILES`).trim();
    const message = String(req.body?.message || '').trim();
    if (!message) {
      res.status(400).json({ error: 'Reply message is required' });
      return;
    }
    const safeHtml = message
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br />');
    const sent = await sendMail(
      inquiry.email,
      subject,
      `Reply to Your Inquiry #${id}`,
      `<p>Dear ${String(inquiry.name || 'Customer').replace(/</g, '&lt;')},</p><p>${safeHtml}</p><p>Regards,<br />TRS TEXTILES Support</p>`
    );
    if (!sent) {
      res.status(503).json({
        error: 'SMTP email is not configured or failed to send. Use the Mail App option or configure SMTP.',
      });
      return;
    }
    const stamp = new Date().toISOString();
    const logEntry = `[Replied ${stamp}] Subject: ${subject} | ${message}`;
    const nextNotes = inquiry.admin_notes
      ? `${inquiry.admin_notes}\n${logEntry}`
      : logEntry;
    await ContactInquiryModel.updateOne(
      { id },
      { $set: { status: 'resolved', admin_notes: nextNotes } }
    );
    res.json({ ok: true, status: 'resolved', admin_notes: nextNotes });
  })
);
// Admin Website Settings
router.get(
  '/admin/settings',
  requireAdmin,
  wrap(async (_req, res) => {
    res.json({ settings: await getSettingsMap() });
  })
);

router.put(
  '/admin/settings',
  requireAdmin,
  wrap(async (req, res) => {
    const incoming = req.body?.settings as Record<string, string> | undefined;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Invalid settings payload.' });
      return;
    }
    for (const [k, v] of Object.entries(incoming)) {
      if (typeof k === 'string' && k.length <= 64 && !k.startsWith('$') && !k.includes('.')) {
        await SiteSettingModel.updateOne(
          { key: k },
          { $set: { key: k, value: String(v ?? '') } },
          { upsert: true }
        );
      }
    }
    routeCache.delete('storefront:raw:v1'); routeCache.delete('storefront:raw:v2'); routeCache.delete('storefront:raw:v4');
    res.json({ settings: await getSettingsMap() });
  })
);

router.post(
  '/admin/settings/test-email',
  requireAdmin,
  wrap(async (req, res) => {
    const settings = await getSettingsMap();
    const recipients = String(
      req.body?.recipients || settings.admin_alert_recipients || settings.support_email || ''
    ).trim();
    if (!recipients) {
      res.status(400).json({ error: 'No recipient email configured.' });
      return;
    }
    res.json({ ok: true, message: `Test email queued for ${recipients}` });
  })
);

router.post(
  '/admin/settings/password',
  requireAdmin,
  wrap(async (req: AuthedRequest, res) => {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (!currentPassword || newPassword.length < 8) {
      res.status(400).json({ error: 'Current password and new password (min 8 chars) required.' });
      return;
    }
    const adminId = req.user?.id;
    const adminUser = adminId
      ? await UserModel.findOne({ id: adminId, role: 'admin' })
      : await UserModel.findOne({ email: String(req.user?.email || '').toLowerCase(), role: 'admin' });
    if (!adminUser || !verifyPassword(currentPassword, adminUser.password_hash || '')) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    adminUser.password_hash = hashPassword(newPassword);
    await adminUser.save();
    res.json({ ok: true, message: 'Admin password updated successfully.' });
  })
);

router.post(
  '/admin/settings/email',
  requireAdmin,
  wrap(async (req: AuthedRequest, res) => {
    const currentPassword = String(req.body?.currentPassword || '');
    const newEmail = String(req.body?.newEmail || '').trim().toLowerCase();
    if (!currentPassword || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      res.status(400).json({ error: 'Current password and a valid new email are required.' });
      return;
    }
    const adminId = req.user?.id;
    const adminUser = adminId
      ? await UserModel.findOne({ id: adminId, role: 'admin' })
      : await UserModel.findOne({ email: String(req.user?.email || '').toLowerCase(), role: 'admin' });
    if (!adminUser || !verifyPassword(currentPassword, adminUser.password_hash || '')) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    const exists = await UserModel.findOne({
      email: newEmail,
      _id: { $ne: adminUser._id },
    }).lean();
    if (exists) {
      res.status(409).json({ error: 'This email is already in use by another account.' });
      return;
    }
    adminUser.email = newEmail;
    await adminUser.save();
    res.json({ ok: true, email: newEmail, message: 'Admin login email updated. Please sign in again if needed.' });
  })
);
// Admin Newsletter Subscribers
router.get(
  '/admin/newsletter',
  requireAdmin,
  wrap(async (_req, res) => {
    const subscribers = await NewsletterSubscriberModel.find()
      .sort({ created_at: -1, id: -1 })
      .lean();
    res.json({ subscribers });
  })
);

router.delete(
  '/admin/newsletter/:id',
  requireAdmin,
  wrap(async (req, res) => {
    await NewsletterSubscriberModel.deleteOne({ id: Number(req.params.id) });
    res.json({ ok: true });
  })
);

// Admin-only Project Source Archive Download (strictly requires admin auth whenever DB is live;
// also accessible in pre-setup mode before MONGODB_URI is configured so the owner can export the repo)
router.get('/admin/export-zip', (req: AuthedRequest, res: Response) => {
  const sendArchive = () => {
    const exportsDir = path.resolve(process.cwd(), 'exports');
router.delete(
  '/admin/orders/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid order id.' });
      return;
    }
    const deleted = await OrderModel.findOneAndDelete({ id });
    if (!deleted) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ ok: true, deletedId: id });
  })
);
    const zipPath = path.resolve(exportsDir, 'TRS.zip');
    if (!zipPath.startsWith(exportsDir + path.sep) || !fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Project archive not found on server.' });
      return;
    }
    res.download(zipPath, 'TRS.zip');
  };

  if (isDbConnected()) {
    requireAdmin(req, res, () => {
      sendArchive();
    });
    return;
  }

  sendArchive();
});

router.use('/reviews', reviewsRouter);
try {
  if (ProductModel?.schema && !ProductModel.schema.path('share_count')) {
    ProductModel.schema.add({ share_count: { type: Number, default: 0 } });
  }
  router.use(createShareRouter(ProductModel));
} catch (err) {
  console.error('shareRoutes mount failed:', err);
}

// Admin Notifications
router.get(
  '/admin/notifications',
  requireAdmin,
  wrap(async (req, res) => {
    const limit = Math.min(Number(req.query?.limit) || 20, 50);
    const recentOrders = await OrderModel.find().sort({ created_at: -1, id: -1 }).limit(limit).lean();
    const notifications = recentOrders.map((o: any) => ({
      id: 'ord_' + String(o._id || o.id),
      type: 'order',
      title: 'New Order #' + (o.order_number || o.id || o._id),
      message: (o.customer_name || 'Customer') + ' - PKR ' + (o.total_amount ?? o.total ?? 0),
      read: Boolean(o.admin_read ?? false),
      createdAt: o.created_at || o.createdAt || new Date().toISOString(),
      targetTab: 'orders',
    }));
    const unreadCount = notifications.filter((n: any) => !n.read).length;
    res.json({ notifications, unreadCount });
  })
);

router.post(
  '/admin/notifications/read-all',
  requireAdmin,
  wrap(async (_req, res) => {
    await OrderModel.updateMany({ admin_read: { $ne: true } }, { $set: { admin_read: true } });
    res.json({ ok: true });
  })
);

// Admin Promotions, Sales & Coupons (CouponModel)
const promoFilter = (rawId: string) => {
  const num = Number(rawId);
  const clauses: Record<string, unknown>[] = [];
  if (Number.isFinite(num) && String(num) === String(rawId).trim()) clauses.push({ id: num });
  if (/^[0-9a-fA-F]{24}$/.test(String(rawId))) clauses.push({ _id: rawId });
  return clauses.length === 1 ? clauses[0] : { $or: clauses };
};

router.get(
  '/admin/promotions',
  requireAdmin,
  wrap(async (_req, res) => {
    const coupons = await CouponModel.find().sort({ created_at: -1, _id: -1 }).lean();
    res.json({ promotions: coupons });
  })
);

router.post(
  '/admin/promotions',
  requireAdmin,
  wrap(async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const code = String(body.code || '').trim().toUpperCase();
    const discountValue = Number(body.discount_value);
    if (!code || !Number.isFinite(discountValue) || discountValue <= 0) {
      res.status(400).json({ error: 'Valid code and positive discount value are required.' });
      return;
    }
    const existing = await CouponModel.findOne({ code }).lean();
    if (existing) {
      res.status(409).json({ error: `Code "${code}" already exists. Edit it or use a unique code.` });
      return;
    }
    const offerType = body.offer_type === 'sale' || body.offer_type === 'deal' ? body.offer_type : 'promotion';
    const id = await getNextSequence('coupons');
    try {
      const created = await (CouponModel as any).create({
        id, code, offer_type: offerType,
        badge_text: String(body.badge_text || '').trim(),
        description: String(body.description || '').trim(),
        discount_type: body.discount_type === 'fixed' ? 'fixed' : 'percentage',
        discount_value: discountValue,
        min_order_amount: Number(body.min_order_amount || 0),
        max_uses: Number(body.max_uses || 500),
        used_count: 0,
        starts_at: String(body.starts_at || ''),
        expires_at: String(body.expires_at || ''),
        is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
        created_at: nowIso(),
      });
      res.status(201).json({ promotion: created });
    } catch (err: any) {
      if (err?.code === 11000 || err?.cause?.code === 11000) {
        res.status(409).json({ error: `Code "${code}" already exists. Edit it or use a unique code.` });
        return;
      }
      throw err;
    }
  })
);

router.put(
  '/admin/promotions/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const filter = promoFilter(req.params.id);
    if (!filter) {
      res.status(400).json({ error: 'Invalid promotion id.' });
      return;
    }
    const payload: Record<string, unknown> = { ...body };
    delete payload._id;
    delete payload.id;
    if (payload.code !== undefined) payload.code = String(payload.code).trim().toUpperCase();
    if (payload.offer_type !== undefined) {
      payload.offer_type =
        payload.offer_type === 'sale' || payload.offer_type === 'deal' ? payload.offer_type : 'promotion';
    }
    const updated = await CouponModel.findOneAndUpdate(filter, { $set: payload }, { returnDocument: 'after' }).lean();
    if (!updated) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }
    res.json({ promotion: updated });
  })
);

router.delete(
  '/admin/promotions/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const filter = promoFilter(req.params.id);
    if (!filter) {
      res.status(400).json({ error: 'Invalid promotion id.' });
      return;
    }
    const deleted = await CouponModel.findOneAndDelete(filter).lean();
    if (!deleted) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }
    res.json({ ok: true });
  })
);

router.get(
  '/promotions/active',
  wrap(async (_req, res) => {
    const now = new Date();
    const coupons = await CouponModel.find({ is_active: true }).lean();
    const active = coupons.filter((c: any) => {
      const starts = c.starts_at ? new Date(c.starts_at) <= now : true;
      const ends = c.expires_at ? new Date(c.expires_at) >= now : true;
      const withinUses = !c.max_uses || Number(c.used_count || 0) < Number(c.max_uses);
      return starts && ends && withinUses;
    });
    res.json({ promotions: active });
  })
);

router.post(
  '/promotions/validate',
  wrap(async (req, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const subtotal = Number(req.body?.subtotal || 0);
    if (!code) {
      res.status(400).json({ error: 'Coupon code is required.' });
      return;
    }
    const now = new Date();
    const promo: any = await CouponModel.findOne({ code, is_active: true }).lean();
    if (!promo) {
      res.status(404).json({ error: 'Invalid or inactive promo code.' });
      return;
    }
    if (promo.starts_at && new Date(promo.starts_at) > now) {
      res.status(400).json({ error: 'Promo code is not active yet.' });
      return;
    }
    if (promo.expires_at && new Date(promo.expires_at) < now) {
      res.status(400).json({ error: 'Promo code has expired.' });
      return;
    }
    if (promo.max_uses && Number(promo.used_count || 0) >= Number(promo.max_uses)) {
      res.status(400).json({ error: 'Promo code usage limit reached.' });
      return;
    }
    const minOrder = Number(promo.min_order_amount || 0);
    if (subtotal < minOrder) {
      res.status(400).json({ error: 'Minimum order amount is PKR ' + minOrder });
      return;
    }
    const discountAmount =
      promo.discount_type === 'fixed'
        ? Math.min(Number(promo.discount_value || 0), subtotal)
        : Math.round((subtotal * Number(promo.discount_value || 0)) / 100);
    res.json({ valid: true, promo, discountAmount });
  })
)






