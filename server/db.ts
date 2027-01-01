import mongoose from 'mongoose';
import {
  BannerModel,
  BrandModel,
  CategoryModel,
  CounterModel,
  CouponModel,
  ProductModel,
  ReviewModel,
  SiteSettingModel,
  SubcategoryModel,
  nowIso,
} from './models.js';

mongoose.set('sanitizeFilter', true);

export const ASSETS = {
  HERO_WINTER: '/src/assets/images/hero_winter_khaddar_1797405949116.jpg',
  MEN_BOSKI: '/src/assets/images/men_boski_cotton_1797405948350.jpg',
  WOMEN_LAWN: '/src/assets/images/women_embroidered_lawn_1797405947683.jpg',
  WOMEN_VELVET: '/src/assets/images/women_velvet_festive_1797405949928.jpg',
  KIDS_COLLECTION: '/src/assets/images/kids_festive_collection_1797405948799.jpg',
  MEN_WASH_WEAR: '/src/assets/images/men_wash_wear_linen_1797405951560.jpg',
  LOGO: '/assets/aistudio/TRS_Textiles_Premium_Fabric_Logo_02e5639d.png',
};

let dbConnectionError: string | null = null;

export function isDbConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

let connectInFlight: Promise<void> | null = null;

export async function ensureDbConnected(): Promise<boolean> {
  if (isDbConnected()) {
    return true;
  }
  if (!connectInFlight) {
    connectInFlight = initDatabase().finally(() => {
      connectInFlight = null;
    });
  }
  await connectInFlight;
  return mongoose.connection.readyState === 1;
}

export function getDbError(): string | null {
  return dbConnectionError;
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function initDatabase(): Promise<void> {
  const rawUri = (process.env.MONGODB_URI || '').trim();
  const uri = rawUri.replace(/^["']|["']$/g, '').trim();
  if (!uri) {
    dbConnectionError =
      'MONGODB_URI is not configured yet. Please add your MongoDB Atlas connection string in Settings > Secrets (or .env).';
    console.warn(`[TRS MongoDB] ${dbConnectionError}`);
    return;
  }

  try {
    mongoose.connection.removeAllListeners('error');
    mongoose.connection.removeAllListeners('disconnected');
    mongoose.connection.on('error', (err) => {
      dbConnectionError = err instanceof Error ? err.message : String(err);
      console.error('[TRS MongoDB] Runtime error:', dbConnectionError);
    });
    mongoose.connection.on('disconnected', () => {
      console.warn('[TRS MongoDB] Disconnected from MongoDB.');
    });

    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 10000,
      maxPoolSize: 10,
      minPoolSize: 0,
      maxIdleTimeMS: 60000,
      family: 4,
    });
    dbConnectionError = null;
    console.info('[TRS MongoDB] Connected to MongoDB successfully.');
    await seedInitialData();
  } catch (err) {
    dbConnectionError =
      err instanceof Error
        ? `Unable to connect to MongoDB: ${err.message}`
        : 'Unable to connect to MongoDB.';
    console.error(`[TRS MongoDB] ${dbConnectionError}`);
  }
}

export interface SeedCatalogSnapshot {
  categories: {
    id: number;
    name: string;
    slug: string;
    description: string;
    image_url: string;
    sort_order: number;
    is_active: boolean;
    created_at: string;
  }[];
  subcategories: {
    id: number;
    category_id: number;
    name: string;
    slug: string;
    description: string;
    image_url: string;
    sort_order: number;
    is_active: boolean;
    created_at: string;
  }[];
  brands: {
    id: number;
    name: string;
    slug: string;
    description: string;
    is_active: boolean;
    created_at: string;
  }[];
  products: {
    id: number;
    name: string;
    slug: string;
    sku: string;
    description: string;
    fabric_type: string;
    fabric_details: string;
    category_id: number;
    subcategory_id: number | null;
    brand_id: number;
    price: number;
    discount_price: number | null;
    colors: string[];
    sizes: string[];
    images: string[];
    stock_quantity: number;
    status: 'active';
    is_featured: boolean;
    is_new_arrival: boolean;
    created_at: string;
    updated_at: string;
  }[];
  banners: {
    id: number;
    title: string;
    subtitle: string;
    badge_text: string;
    cta_text: string;
    cta_link: string;
    image_url: string;
    sort_order: number;
    is_active: boolean;
    created_at: string;
  }[];
  coupons: {
    id: number;
    code: string;
    description: string;
    discount_type: 'percentage' | 'fixed';
    discount_value: number;
    min_order_amount: number;
    max_uses: number;
    used_count: number;
    expires_at: string;
    is_active: boolean;
    created_at: string;
  }[];
  reviews: {
    id: number;
    product_id: number;
    user_id: number | null;
    customer_name: string;
    rating: number;
    title: string;
    comment: string;
    status: 'approved';
    created_at: string;
  }[];
  settings: Record<string, string>;
}

let cachedSeedCatalog: SeedCatalogSnapshot | null = null;

export function getSeedCatalog(): SeedCatalogSnapshot {
  const ts = nowIso();
  cachedSeedCatalog = {
    categories: [],
    subcategories: [],
    products: [],
    settings: {},
    updated_at: ts,
  } as unknown as SeedCatalogSnapshot;
  return cachedSeedCatalog;
}

let settingsSeeded = false;

async function seedInitialData(): Promise<void> {
  if (settingsSeeded) return;
  const existingCatCount = await CategoryModel.countDocuments();
  if (existingCatCount > 0) {
    const defaults: Record<string, string> = {
      support_email: 'trstextileofficial@gmail.com',
      showroom_address: '',
      instagram_url: 'https://www.instagram.com/trs_textile',
      tiktok_url: 'https://www.tiktok.com/@trstextile.store',
      facebook_url: '',
      google_analytics_id: '',
      meta_pixel_id: '',
      jazzcash_account_details: 'JazzCash / EasyPaisa Merchant Ã‚Â· 0300-8452910 (TRS Textiles)',
    };
    for (const [key, value] of Object.entries(defaults)) {
      await SiteSettingModel.updateOne({ key }, { $setOnInsert: { key, value } }, { upsert: true });
    }
    const existingProductCount = await ProductModel.countDocuments();
    if (false && existingProductCount === 0 && process.env.ALLOW_PRODUCT_RESEED === 'true') { /* disabled */ }
    settingsSeeded = true;
    return;
  }

  // Initial catalog seeding disabled to prevent re-inserting deleted demo items.
  return;
}



