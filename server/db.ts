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
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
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
  if (cachedSeedCatalog) return cachedSeedCatalog;

  const ts = nowIso();
  const menId = 1;
  const womenId = 2;
  const kidsId = 3;

  const categories = [
    {
      id: menId,
      name: 'Men',
      slug: 'men',
      description:
        'Refined unstitched suiting in Boski silk, Egyptian cotton, wash & wear, winter khaddar, and pure linen.',
      image_url: ASSETS.MEN_BOSKI,
      sort_order: 1,
      is_active: true,
      created_at: ts,
    },
    {
      id: womenId,
      name: 'Women',
      slug: 'women',
      description:
        'Exquisite Pakistani embroidered lawn, luxury velvet, karandi, jacquard, chiffon, and seasonal unstitched ensembles.',
      image_url: ASSETS.WOMEN_LAWN,
      sort_order: 2,
      is_active: true,
      created_at: ts,
    },
    {
      id: kidsId,
      name: 'Kids',
      slug: 'kids',
      description:
        'Breathable cotton kurtas, festive embroidered wear, and soft unstitched seasonal fabrics tailored for children.',
      image_url: ASSETS.KIDS_COLLECTION,
      sort_order: 3,
      is_active: true,
      created_at: ts,
    },
  ];

  // 2. Seed All 38 Subcategories with Unique Local Studio Images
  const menSubs = [
    { name: 'Cotton Fabric', desc: '100% pure long-staple Egyptian and Giza cotton suiting.' },
    { name: 'Wash & Wear', desc: 'Wrinkle-resistant all-season blended suiting with graceful fall.' },
    { name: 'Boski', desc: 'Signature double-ghora and 8-pound spun silk Boski classics.' },
    { name: 'Khaddar', desc: 'Warm handloom-inspired winter Khaddar in earthy heritage tones.' },
    { name: 'Linen', desc: 'Breathable woven linen for effortless warm-weather tailoring.' },
    { name: 'Cambric', desc: 'Crisp high-thread-count cambric for structured daytime wear.' },
    { name: 'Lawn', desc: 'Featherlight summer lawn suiting engineered for peak comfort.' },
    { name: 'Blended Fabric', desc: 'Refined cotton-poly blends combining luster and durability.' },
    { name: 'Unstitched Fabric', desc: '4.5-meter signature unstitched suiting lengths with selvedge.' },
    { name: 'Suit Collections', desc: 'Curated formal and festive menswear suit lengths.' },
    { name: 'Seasonal Collections', desc: 'Limited winter wool-blends and mid-season capsule releases.' },
  ];

  const womenSubs = [
    { name: 'Lawn', desc: 'Airy everyday Pakistani lawn prints with rich colorfast dyes.' },
    { name: 'Premium Lawn', desc: 'Ultra-fine 90/70 lawn paired with pure chiffon and voile dupattas.' },
    { name: 'Embroidered Lawn', desc: 'Intricate Schiffli and threadwork fronts on premium lawn.' },
    { name: 'Chiffon', desc: 'Fluid pure crinkle chiffon crafted for evening celebrations.' },
    { name: 'Organza', desc: 'Sheer structured organza adorned with zari and resham motifs.' },
    { name: 'Silk', desc: 'Lustrous raw silk and digital-printed charmeuse ensembles.' },
    { name: 'Khaddar', desc: 'Soft-brushed winter Khaddar with woven shawls and embroidery.' },
    { name: 'Linen', desc: 'Drape-friendly winter and mid-season slub linen suits.' },
    { name: 'Cotton', desc: 'Breathable everyday cotton prints and textured weaves.' },
    { name: 'Cambric', desc: 'Mid-season smooth cambric ideal for crisp tailored silhouettes.' },
    { name: 'Karandi', desc: 'Textured heirloom Karandi embroidered with winter florals.' },
    { name: 'Jacquard', desc: 'Self-woven metallic and tonal jacquard formal ensembles.' },
    { name: 'Net', desc: 'Delicate embroidered net crafted for wedding festivities.' },
    { name: 'Velvet', desc: 'Plush micro-9000 royal velvet with antique gold zari borders.' },
    { name: 'Digital Printed Fabric', desc: 'High-definition botanical and heritage architectural prints.' },
    { name: 'Unstitched 2-Piece Suits', desc: 'Versatile shirt-trouser and shirt-dupatta unstitched pairings.' },
    { name: 'Unstitched 3-Piece Suits', desc: 'Complete shirt, trouser, and dupatta ensembles with patches.' },
    { name: 'Ready-to-Wear', desc: 'Tailored pret silhouettes ready to wear straight from our atelier.' },
    { name: 'Seasonal Collections', desc: 'Winter 2026 Khaddar, Dhanak, and festive evening edits.' },
  ];

  const kidsSubs = [
    { name: 'Boys Clothing', desc: 'Tailored traditional kurtas, shalwar suits, and waistcoats.' },
    { name: 'Girls Clothing', desc: 'Embroidered frocks, festive peshwas, and breathable lawn sets.' },
    { name: 'Kids Cotton Fabric', desc: 'Skin-friendly 100% pure combed cotton lengths for kids.' },
    { name: 'Kids Lawn', desc: 'Lightweight summer lawn prints crafted for active comfort.' },
    { name: 'Kids Casual Wear', desc: 'Easy-care everyday separates in soft pastel palettes.' },
    { name: 'Kids Formal Wear', desc: 'Festive Eid and wedding attire with delicate hand-finishing.' },
    { name: 'Kids Seasonal Collections', desc: 'Cozy winter khaddar and festive summer capsules for juniors.' },
    { name: 'Kids Unstitched Fabric', desc: 'Custom-cut unstitched fabric lengths for bespoke kids tailoring.' },
  ];

  const subIdMap: Record<string, number> = {};
  const subImgById: Record<number, string> = {};
  const subcategories: SeedCatalogSnapshot['subcategories'] = [];
  let subSeq = 0;

  for (let idx = 0; idx < menSubs.length; idx++) {
    const s = menSubs[idx];
    const id = ++subSeq;
    const slug = `men-${slugify(s.name)}`;
    const image_url = `/src/assets/images/subcategories/${slug}.jpg`;
    subIdMap[`men:${s.name}`] = id;
    subImgById[id] = image_url;
    subcategories.push({
      id,
      category_id: menId,
      name: s.name,
      slug,
      description: s.desc,
      image_url,
      sort_order: idx + 1,
      is_active: true,
      created_at: ts,
    });
  }

  for (let idx = 0; idx < womenSubs.length; idx++) {
    const s = womenSubs[idx];
    const id = ++subSeq;
    const slug = `women-${slugify(s.name)}`;
    const image_url = `/src/assets/images/subcategories/${slug}.jpg`;
    subIdMap[`women:${s.name}`] = id;
    subImgById[id] = image_url;
    subcategories.push({
      id,
      category_id: womenId,
      name: s.name,
      slug,
      description: s.desc,
      image_url,
      sort_order: idx + 1,
      is_active: true,
      created_at: ts,
    });
  }

  for (let idx = 0; idx < kidsSubs.length; idx++) {
    const s = kidsSubs[idx];
    const id = ++subSeq;
    const slug = `kids-${slugify(s.name)}`;
    const image_url = `/src/assets/images/subcategories/${slug}.jpg`;
    subIdMap[`kids:${s.name}`] = id;
    subImgById[id] = image_url;
    subcategories.push({
      id,
      category_id: kidsId,
      name: s.name,
      slug,
      description: s.desc,
      image_url,
      sort_order: idx + 1,
      is_active: true,
      created_at: ts,
    });
  }

  // 3. Seed Brands
  const bSignature = 1;
  const bLoom = 2;
  const bAtelier = 3;
  const bJunior = 4;

  const brands: SeedCatalogSnapshot['brands'] = [
    {
      id: bSignature,
      name: 'TRS Textiles Signature',
      slug: 'trs-signature',
      description: 'Flagship heritage unstitched textiles crafted in Pakistan.',
      is_active: true,
      created_at: ts,
    },
    {
      id: bLoom,
      name: 'TRS Heritage Loom',
      slug: 'trs-heritage-loom',
      description: 'Hand-finished winter Khaddar, Karandi, and artisan weaves.',
      is_active: true,
      created_at: ts,
    },
    {
      id: bAtelier,
      name: 'TRS Festive Atelier',
      slug: 'trs-festive-atelier',
      description: 'Luxury embroidered velvet, silk, chiffon, and formal ensembles.',
      is_active: true,
      created_at: ts,
    },
    {
      id: bJunior,
      name: 'TRS Junior',
      slug: 'trs-junior',
      description: 'Soft, breathable everyday and festive collections for kids.',
      is_active: true,
      created_at: ts,
    },
  ];

  // 4. Seed 23 Authentic Pakistani Textile Products
  const productsSeed = [
    // MEN
    {
      name: 'Royal 8-Pound Pure Silk Boski Suit',
      sku: 'TRS-M-BSK-001',
      desc: 'Lustrous spun silk Boski unstitched menswear suit prized for its fluid drape, natural sheen, and timeless Pakistani elegance.',
      fabricType: 'Boski',
      fabricDetails: 'Cutting: 4.5 Meters Unstitched (56" Width) | Weight: 8 Pound Original Spun Boski | Finish: Natural Pearl Luster | Season: All-Season Formal',
      catId: menId,
      subId: subIdMap['men:Boski'],
      brandId: bSignature,
      price: 12500,
      discount: 10950,
      colors: ['Pearl Cream', 'Antique Ivory', 'Champagne Gold'],
      sizes: ['Unstitched (4.5m)'],
      stock: 34,
      featured: true,
      newArrival: true,
    },
    {
      name: 'Giza 88 Egyptian Long-Staple Cotton',
      sku: 'TRS-M-CTN-002',
      desc: 'Breathable 100% Egyptian long-staple cotton woven with a crisp selvedge finish for impeccable summer tailoring.',
      fabricType: 'Cotton Fabric',
      fabricDetails: 'Cutting: 4.5 Meters Unstitched | Composition: 100% Mercerized Egyptian Cotton | Finish: Crisp Soft-Touch | Season: Spring / Summer',
      catId: menId,
      subId: subIdMap['men:Cotton Fabric'],
      brandId: bSignature,
      price: 5800,
      discount: 4950,
      colors: ['Midnight Navy', 'Pearl White', 'Sky Slate', 'Sandstone'],
      sizes: ['Unstitched (4.5m)'],
      stock: 62,
      featured: true,
      newArrival: false,
    },
    {
      name: 'Executive Wrinkle-Free Wash & Wear Suiting',
      sku: 'TRS-M-WNW-003',
      desc: 'Engineered all-season Wash & Wear fabric delivering sharp creases, rich matte fall, and effortless daily care.',
      fabricType: 'Wash & Wear',
      fabricDetails: 'Cutting: 4.5 Meters Unstitched | Composition: 65% Viscose / 35% Fine Poly | Care: Easy Wash, Minimal Ironing | Season: All-Season',
      catId: menId,
      subId: subIdMap['men:Wash & Wear'],
      brandId: bSignature,
      price: 4600,
      discount: 3850,
      colors: ['Charcoal', 'Deep Navy', 'Camel Tan', 'Olive Drab'],
      sizes: ['Unstitched (4.5m)'],
      stock: 85,
      featured: true,
      newArrival: true,
    },
    {
      name: 'Artisan Winter Loom Khaddar Suiting',
      sku: 'TRS-M-KHD-004',
      desc: 'Heavyweight winter Khaddar spun with soft-brushed yarns to provide breathable warmth and heritage character.',
      fabricType: 'Khaddar',
      fabricDetails: 'Cutting: 4.5 Meters Unstitched | Weight: 230 GSM Winter Loom | Texture: Soft-Brushed Slub | Season: Autumn / Winter',
      catId: menId,
      subId: subIdMap['men:Khaddar'],
      brandId: bLoom,
      price: 5200,
      discount: 4450,
      colors: ['Camel Brown', 'Espresso', 'Slate Navy', 'Warm Stone'],
      sizes: ['Unstitched (4.5m)'],
      stock: 48,
      featured: false,
      newArrival: true,
    },
    {
      name: 'Sovereign Pure Woven Linen Unstitched',
      sku: 'TRS-M-LIN-005',
      desc: 'Relaxed luxury linen with airy slub texture, tailored for sunlit gatherings and refined daytime comfort.',
      fabricType: 'Linen',
      fabricDetails: 'Cutting: 4.5 Meters Unstitched | Composition: Pure Combed Linen Blend | Breathability: High | Season: Summer / Mid-Season',
      catId: menId,
      subId: subIdMap['men:Linen'],
      brandId: bSignature,
      price: 5400,
      discount: null,
      colors: ['Oatmeal', 'Crisp White', 'Indigo Slate'],
      sizes: ['Unstitched (4.5m)'],
      stock: 40,
      featured: false,
      newArrival: false,
    },
    {
      name: 'Grace Heritage Wool-Blended Suit Collection',
      sku: 'TRS-M-SUT-006',
      desc: 'Distinguished tropical wool-blended menswear fabric featuring subtle herringbone depth and refined formal drape.',
      fabricType: 'Blended Fabric',
      fabricDetails: 'Cutting: 4.5 Meters Unstitched | Composition: Fine Merino Wool Blend | Packaging: Signature TRS Gift Box | Season: Winter Formal',
      catId: menId,
      subId: subIdMap['men:Suit Collections'],
      brandId: bLoom,
      price: 7900,
      discount: 6850,
      colors: ['Obsidian Black', 'Midnight Navy', 'Graphite Grey'],
      sizes: ['Unstitched (4.5m)'],
      stock: 29,
      featured: true,
      newArrival: true,
    },
    {
      name: 'Fine Combed Cambric Daytime Suiting',
      sku: 'TRS-M-CMB-007',
      desc: 'Smooth, tightly woven cambric fabric that holds crisp collars and cuffs from morning through evening.',
      fabricType: 'Cambric',
      fabricDetails: 'Cutting: 4.5 Meters Unstitched | Yarn Count: 60x60 Fine Combed | Finish: Silky Matte | Season: Mid-Season',
      catId: menId,
      subId: subIdMap['men:Cambric'],
      brandId: bSignature,
      price: 4200,
      discount: 3650,
      colors: ['Ivory Mist', 'Steel Blue', 'Sand Beige'],
      sizes: ['Unstitched (4.5m)'],
      stock: 54,
      featured: false,
      newArrival: false,
    },

    // WOMEN
    {
      name: 'Zariyat Embroidered Lawn 3-Piece Ensemble',
      sku: 'TRS-W-ELW-101',
      desc: 'Delicate ivory and antique-gold Schiffli embroidered lawn shirt paired with a painterly floral crinkle chiffon dupatta and dyed cambric trouser.',
      fabricType: 'Embroidered Lawn',
      fabricDetails: 'Shirt: 3.0m Embroidered 90/70 Lawn + Organza Daman Patch | Dupatta: 2.5m Digital Printed Pure Chiffon | Trouser: 2.5m Dyed Cambric',
      catId: womenId,
      subId: subIdMap['women:Embroidered Lawn'],
      brandId: bSignature,
      price: 7450,
      discount: 6450,
      colors: ['Ivory Gold', 'Blush Rose', 'Sage Mist'],
      sizes: ['Unstitched 3-Piece'],
      stock: 46,
      featured: true,
      newArrival: true,
    },
    {
      name: 'Noor-e-Shahi Royal Velvet 3-Piece Festive',
      sku: 'TRS-W-VLV-102',
      desc: 'Opulent Micro-9000 plush velvet ensemble enriched with intricate antique gold tilla and zari heritage borders and a sheer embroidered organza dupatta.',
      fabricType: 'Velvet',
      fabricDetails: 'Shirt: 3.0m Micro-9000 Embroidered Velvet | Dupatta: 2.5m Zari Embroidered Organza | Trouser: 2.5m Raw Silk | Season: Winter Festive / Wedding',
      catId: womenId,
      subId: subIdMap['women:Velvet'],
      brandId: bAtelier,
      price: 16500,
      discount: 14250,
      colors: ['Royal Burgundy', 'Emerald Forest', 'Midnight Navy'],
      sizes: ['Unstitched 3-Piece'],
      stock: 19,
      featured: true,
      newArrival: true,
    },
    {
      name: 'Winter 2026 Paisley Khaddar 3-Piece with Shawl',
      sku: 'TRS-W-KHD-103',
      desc: 'Signature TRS Winter 2026 Khaddar unstitched suit paired with a woven heritage paisley shawl and embroidered neckline patch.',
      fabricType: 'Khaddar',
      fabricDetails: 'Shirt: 3.0m Digital Printed Slub Khaddar + Embroidered Gala Patch | Shawl: 2.5m Woven Paisley Wool-Blend Shawl | Trouser: 2.5m Dyed Khaddar',
      catId: womenId,
      subId: subIdMap['women:Khaddar'],
      brandId: bLoom,
      price: 6850,
      discount: 5650,
      colors: ['Spiced Terracotta', 'Midnight Indigo', 'Mustard Ochre'],
      sizes: ['Unstitched 3-Piece'],
      stock: 58,
      featured: true,
      newArrival: true,
    },
    {
      name: 'Mehfil Embroidered Karandi 3-Piece Suit',
      sku: 'TRS-W-KRN-104',
      desc: 'Rich textured winter Karandi embellished with resham botanical motifs and accompanied by a contrast jacquard winter shawl.',
      fabricType: 'Karandi',
      fabricDetails: 'Shirt: 3.0m Embroidered Karandi Front & Sleeves | Shawl: 2.5m Jacquard Karandi | Trouser: 2.5m Dyed Karandi',
      catId: womenId,
      subId: subIdMap['women:Karandi'],
      brandId: bLoom,
      price: 8200,
      discount: 7150,
      colors: ['Antique Mustard', 'Ivory Navy', 'Deep Rust'],
      sizes: ['Unstitched 3-Piece'],
      stock: 31,
      featured: true,
      newArrival: true,
    },
    {
      name: 'Gulbahar Premium Lawn Unstitched 3-Piece',
      sku: 'TRS-W-PLW-105',
      desc: 'Feather-soft high-count premium lawn printed in soft botanical watercolors with a breezy voile dupatta.',
      fabricType: 'Premium Lawn',
      fabricDetails: 'Shirt: 3.0m 90/70 Premium Printed Lawn | Dupatta: 2.5m Swiss Voile | Trouser: 2.5m Dyed Cotton Cambric',
      catId: womenId,
      subId: subIdMap['women:Premium Lawn'],
      brandId: bSignature,
      price: 5250,
      discount: 4450,
      colors: ['Cream Botanical', 'Powder Blue', 'Soft Peach'],
      sizes: ['Unstitched 3-Piece'],
      stock: 72,
      featured: false,
      newArrival: true,
    },
    {
      name: 'Shahi Zari Jacquard Formal 3-Piece',
      sku: 'TRS-W-JCQ-106',
      desc: 'Self-woven metallic motif jacquard suit designed for festive dinners, combining timeless sheen with structured grace.',
      fabricType: 'Jacquard',
      fabricDetails: 'Shirt: 3.0m Banarsi-Inspired Woven Jacquard | Dupatta: 2.5m Zari Organza | Trouser: 2.5m Dyed Raw Silk',
      catId: womenId,
      subId: subIdMap['women:Jacquard'],
      brandId: bAtelier,
      price: 9800,
      discount: 8450,
      colors: ['Royal Navy Gold', 'Crimson Gold', 'Champagne Ivory'],
      sizes: ['Unstitched 3-Piece'],
      stock: 27,
      featured: true,
      newArrival: false,
    },
    {
      name: 'Afsana Pure Crinkle Chiffon Embroidered 3-Piece',
      sku: 'TRS-W-CHF-107',
      desc: 'Ethereal crinkle chiffon shirt delicately embroidered with tonal sequins and resham thread, paired with matching embroidered dupatta.',
      fabricType: 'Chiffon',
      fabricDetails: 'Shirt: 3.0m Embroidered Crinkle Chiffon + Slip | Dupatta: 2.5m Embroidered Chiffon | Trouser: 2.5m Grip Silk',
      catId: womenId,
      subId: subIdMap['women:Chiffon'],
      brandId: bAtelier,
      price: 11900,
      discount: 10200,
      colors: ['Emerald', 'Dusty Plum', 'Ivory Pearl'],
      sizes: ['Unstitched 3-Piece'],
      stock: 22,
      featured: false,
      newArrival: true,
    },
    {
      name: 'Sadaf Digital Printed Lawn 2-Piece Suit',
      sku: 'TRS-W-2PC-108',
      desc: 'Effortless daily elegance in breathable digital-printed lawn shirt paired with a matching printed cambric trouser.',
      fabricType: 'Digital Printed Fabric',
      fabricDetails: 'Shirt: 2.5m Digital Printed Lawn | Trouser: 2.5m Printed Lawn / Cambric | Season: Summer Everyday',
      catId: womenId,
      subId: subIdMap['women:Unstitched 2-Piece Suits'],
      brandId: bSignature,
      price: 3450,
      discount: 2950,
      colors: ['Ivory Floral', 'Teal Meadow', 'Sandstone Bloom'],
      sizes: ['Unstitched 2-Piece'],
      stock: 94,
      featured: false,
      newArrival: false,
    },
    {
      name: 'Hoorain Embroidered Organza Festive 3-Piece',
      sku: 'TRS-W-ORG-109',
      desc: 'Translucent fine organza crafted with scalloped zari borders and hand-touched floral embroidery for formal soirÃ©es.',
      fabricType: 'Organza',
      fabricDetails: 'Shirt: 3.0m Embroidered Sheer Organza + Raw Silk Undershirt | Dupatta: 2.5m Scalloped Organza | Trouser: 2.5m Raw Silk',
      catId: womenId,
      subId: subIdMap['women:Organza'],
      brandId: bAtelier,
      price: 13500,
      discount: 11800,
      colors: ['Bottle Green', 'Burgundy', 'Champagne'],
      sizes: ['Unstitched 3-Piece'],
      stock: 16,
      featured: false,
      newArrival: true,
    },
    {
      name: 'Nayaab Stitched Pret Embroidered Kurta Set',
      sku: 'TRS-W-RTW-110',
      desc: 'Tailored ready-to-wear A-line embroidered cotton cambric kurta paired with cigarette trousers for instant polished dressing.',
      fabricType: 'Cambric',
      fabricDetails: '2-Piece Ready-to-Wear Stitched Ensemble | Fabric: Soft Combed Cambric | Craft: Tonal Threadwork Neckline & Cuffs',
      catId: womenId,
      subId: subIdMap['women:Ready-to-Wear'],
      brandId: bSignature,
      price: 6900,
      discount: 5950,
      colors: ['Warm Ivory', 'Navy Heritage'],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      stock: 38,
      featured: true,
      newArrival: true,
    },
    {
      name: 'Silk Charmeuse Heritage Digital 3-Piece',
      sku: 'TRS-W-SLK-111',
      desc: 'Fluid medium silk ensemble printed with archival Mughal florals and finished with embroidered organza sleeve borders.',
      fabricType: 'Silk',
      fabricDetails: 'Shirt: 3.0m Printed Medium Silk + Embroidered Patches | Dupatta: 2.5m Silk Chiffon | Trouser: 2.5m Raw Silk',
      catId: womenId,
      subId: subIdMap['women:Silk'],
      brandId: bAtelier,
      price: 9400,
      discount: null,
      colors: ['Midnight Gold', 'Ruby Wine', 'Emerald'],
      sizes: ['Unstitched 3-Piece'],
      stock: 25,
      featured: false,
      newArrival: false,
    },

    // KIDS
    {
      name: 'Boys Ivory Embroidered Cotton Kurta Pajama',
      sku: 'TRS-K-BOY-201',
      desc: 'Breathable pure combed cotton kurta featuring refined gold-thread band collar embroidery paired with tailored crisp white pajama.',
      fabricType: 'Kids Cotton Fabric',
      fabricDetails: '2-Piece Stitched Boys Set | Fabric: 100% Soft Combed Cotton | Details: Mandarin Collar with Gold Resham Stitch',
      catId: kidsId,
      subId: subIdMap['kids:Boys Clothing'],
      brandId: bJunior,
      price: 3850,
      discount: 3250,
      colors: ['Cream Ivory', 'Sky Blue', 'Royal Navy'],
      sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-12Y'],
      stock: 52,
      featured: true,
      newArrival: true,
    },
    {
      name: 'Girls Peach Blossom Embroidered Festive Frock',
      sku: 'TRS-K-GRL-202',
      desc: 'Enchanting flared festive frock in soft cotton-silk embellished with delicate pastel floral embroidery and shimmering hem detail.',
      fabricType: 'Kids Formal Wear',
      fabricDetails: '2-Piece Stitched Girls Frock + Soft Cotton Trouser | Lining: Breathable 100% Cotton Voile | Occasion: Eid & Family Celebrations',
      catId: kidsId,
      subId: subIdMap['kids:Girls Clothing'],
      brandId: bJunior,
      price: 4450,
      discount: 3750,
      colors: ['Blush Peach', 'Ivory Gold', 'Mint Sage'],
      sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-12Y'],
      stock: 41,
      featured: true,
      newArrival: true,
    },
    {
      name: 'Junior Pure Soft Cotton Unstitched Bundle',
      sku: 'TRS-K-UNS-203',
      desc: 'Gentle, hypoallergenic combed cotton unstitched fabric cut specifically for custom childrenâ€™s tailoring.',
      fabricType: 'Kids Cotton Fabric',
      fabricDetails: 'Cutting: 3.0 Meters Kids Unstitched Length | Composition: 100% Pure Combed Cotton | Finish: Pre-Washed Ultra Soft',
      catId: kidsId,
      subId: subIdMap['kids:Kids Unstitched Fabric'],
      brandId: bJunior,
      price: 2450,
      discount: 2100,
      colors: ['Ivory', 'Sage Green', 'Powder Blue'],
      sizes: ['Unstitched (3.0m)'],
      stock: 76,
      featured: false,
      newArrival: true,
    },
    {
      name: 'Kids Summer Breeze Lawn Casual Kurta Set',
      sku: 'TRS-K-LWN-204',
      desc: 'Lightweight everyday printed lawn two-piece crafted for maximum movement and breathability in warm weather.',
      fabricType: 'Kids Lawn',
      fabricDetails: '2-Piece Ready-to-Wear | Fabric: 100% Airy Kids Lawn | Care: Machine Wash Cold',
      catId: kidsId,
      subId: subIdMap['kids:Kids Lawn'],
      brandId: bJunior,
      price: 2950,
      discount: 2550,
      colors: ['Sky Floral', 'Olive Stripe', 'Buttercream'],
      sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
      stock: 64,
      featured: false,
      newArrival: false,
    },
    {
      name: 'Junior Winter Khaddar Heritage Kurta Set',
      sku: 'TRS-K-SEA-205',
      desc: 'Soft-brushed winter Khaddar kurta shalwar tailored to keep children warm and stylish throughout the winter season.',
      fabricType: 'Khaddar',
      fabricDetails: '2-Piece Stitched Winter Set | Fabric: Soft-Brushed Kids Khaddar | Season: Winter 2026',
      catId: kidsId,
      subId: subIdMap['kids:Kids Seasonal Collections'],
      brandId: bJunior,
      price: 3650,
      discount: 3150,
      colors: ['Warm Camel', 'Navy', 'Olive'],
      sizes: ['3-4Y', '5-6Y', '7-8Y', '9-10Y'],
      stock: 44,
      featured: true,
      newArrival: true,
    },
  ];

  const productIds: number[] = [];
  const products: SeedCatalogSnapshot['products'] = [];
  let prodSeq = 0;
  for (const p of productsSeed) {
    const id = ++prodSeq;
    const primaryImg = subImgById[p.subId] || ASSETS.MEN_BOSKI;
    const secondaryDefault =
      p.catId === menId
        ? '/src/assets/images/subcategories/men-unstitched-fabric.jpg'
        : p.catId === womenId
          ? '/src/assets/images/subcategories/women-unstitched-3-piece-suits.jpg'
          : '/src/assets/images/subcategories/kids-kids-formal-wear.jpg';
    const secondaryFallback =
      p.catId === menId
        ? '/src/assets/images/subcategories/men-seasonal-collections.jpg'
        : p.catId === womenId
          ? '/src/assets/images/subcategories/women-seasonal-collections.jpg'
          : '/src/assets/images/subcategories/kids-kids-seasonal-collections.jpg';
    const secondaryImg = secondaryDefault !== primaryImg ? secondaryDefault : secondaryFallback;

    productIds.push(id);
    products.push({
      id,
      name: p.name,
      slug: slugify(p.name),
      sku: p.sku,
      description: p.desc,
      fabric_type: p.fabricType,
      fabric_details: p.fabricDetails,
      category_id: p.catId,
      subcategory_id: p.subId,
      brand_id: p.brandId,
      price: p.price,
      discount_price: p.discount,
      colors: p.colors,
      sizes: p.sizes,
      images: [primaryImg, secondaryImg],
      stock_quantity: p.stock,
      status: 'active',
      is_featured: p.featured,
      is_new_arrival: p.newArrival,
      created_at: ts,
      updated_at: ts,
    });
  }

  // 5. Seed Banners
  const banners: SeedCatalogSnapshot['banners'] = [
    {
      id: 1,
      title: 'Winter 2026 Khaddar & Karandi Edit',
      subtitle:
        'Heirloom winter weaves crafted in Faisalabad with embroidered shawls, rich paisley jacquards, and timeless Pakistani elegance.',
      badge_text: 'New Arrivals Â· Winter 2026',
      cta_text: 'Shop Winter Edit',
      cta_link: '/new-arrivals',
      image_url: ASSETS.HERO_WINTER,
      sort_order: 1,
      is_active: true,
      created_at: ts,
    },
    {
      id: 2,
      title: 'Royal Festive Velvet & Jacquard',
      subtitle:
        'Micro-9000 plush velvet and zari-woven organza unstitched ensembles designed for winter weddings and evening celebrations.',
      badge_text: 'Festive Atelier',
      cta_text: 'Explore Women',
      cta_link: '/category/women',
      image_url: ASSETS.WOMEN_VELVET,
      sort_order: 2,
      is_active: true,
      created_at: ts,
    },
    {
      id: 3,
      title: 'Signature Menâ€™s Boski & Egyptian Cotton',
      subtitle:
        '8-pound spun silk Boski, Giza 88 cotton, and executive wash & wear lengths cut to 4.5 meters with woven selvedge.',
      badge_text: 'Menswear Unstitched',
      cta_text: 'Explore Men',
      cta_link: '/category/men',
      image_url: ASSETS.MEN_BOSKI,
      sort_order: 3,
      is_active: true,
      created_at: ts,
    },
  ];

  // 6. Seed Coupons
  const coupons: SeedCatalogSnapshot['coupons'] = [
    {
      id: 1,
      code: 'WELCOME10',
      description: '10% off on your first TRS Textiles order above Rs. 3,000',
      discount_type: 'percentage',
      discount_value: 10,
      min_order_amount: 3000,
      max_uses: 500,
      used_count: 0,
      expires_at: '2027-12-31',
      is_active: true,
      created_at: ts,
    },
    {
      id: 2,
      code: 'WINTER500',
      description: 'Flat Rs. 500 off on Winter 2026 orders above Rs. 5,000',
      discount_type: 'fixed',
      discount_value: 500,
      min_order_amount: 5000,
      max_uses: 500,
      used_count: 0,
      expires_at: '2027-06-30',
      is_active: true,
      created_at: ts,
    },
  ];

  // 7. Seed Reviews
  const reviews: SeedCatalogSnapshot['reviews'] =
    productIds.length >= 19
      ? [
          {
            id: 1,
            product_id: productIds[0],
            user_id: null,
            customer_name: 'Tariq Mahmood â€” Lahore',
            rating: 5,
            title: 'Genuine 8-pound Boski fall',
            comment:
              'The drape and natural sheen of the Pearl Cream Boski exceeded expectations. Tailored cleanly with zero shrinkage after cold soak.',
            status: 'approved',
            created_at: ts,
          },
          {
            id: 2,
            product_id: productIds[7],
            user_id: null,
            customer_name: 'Ayesha Kamran â€” Islamabad',
            rating: 5,
            title: 'Crisp embroidery & soft lawn',
            comment:
              'Ordered the Zariyat 3-piece for a daytime dinner. The chiffon dupatta colors match the photographs accurately and the lawn is remarkably breathable.',
            status: 'approved',
            created_at: ts,
          },
          {
            id: 3,
            product_id: productIds[8],
            user_id: null,
            customer_name: 'Sana Fawad â€” Karachi',
            rating: 5,
            title: 'Heirloom quality velvet',
            comment:
              'The Royal Burgundy velvet has rich depth and the antique zari border looks couture-grade. Fast COD delivery to DHA Karachi in 3 days.',
            status: 'approved',
            created_at: ts,
          },
          {
            id: 4,
            product_id: productIds[9],
            user_id: null,
            customer_name: 'Hina Zubair â€” Multan',
            rating: 5,
            title: 'Warm yet lightweight winter Khaddar',
            comment:
              'Loved the woven paisley shawl included with this Khaddar suit. Fabric weight feels substantial without being bulky.',
            status: 'approved',
            created_at: ts,
          },
          {
            id: 5,
            product_id: productIds[18],
            user_id: null,
            customer_name: 'Bilal Siddiqui â€” Rawalpindi',
            rating: 5,
            title: 'Soft cotton for kids',
            comment:
              'Bought the ivory kurta set for my 6-year-old son. Stitching is neat and the cotton stayed soft after multiple washes.',
            status: 'approved',
            created_at: ts,
          },
        ]
      : [];

  // 8. Seed Default Site Settings
  const settings: Record<string, string> = {
    store_name: 'TRS TEXTILES',
    tagline: 'Premium Unstitched Fabrics & Apparel',
    announcement_bar: 'Free Delivery Across Pakistan on Orders Above Rs. 5,000',
    support_email: 'trstextileofficial@gmail.com',
    support_phone: '0341-4805407',
    whatsapp_number: '0341-4805407',
    showroom_address: '',
    free_shipping_threshold: '5000',
    standard_shipping_fee: '250',
    currency: 'PKR',
    cod_enabled: 'true',
    bank_transfer_enabled: 'true',
    jazzcash_enabled: 'true',
    card_gateway_enabled: 'false',
    bank_account_details: 'TRS Textiles Â· Bank Transfer details provided on confirmation',
    jazzcash_account_details: 'JazzCash / EasyPaisa Â· Contact WhatsApp for account details',
    instagram_url: 'https://www.instagram.com/trs_textile',
    facebook_url: '',
    tiktok_url: 'https://www.tiktok.com/@trstextile.store',
    google_analytics_id: '',
    meta_pixel_id: '',
  };

  cachedSeedCatalog = {
    categories,
    subcategories,
    brands,
    products,
    banners,
    coupons,
    reviews,
    settings,
  };
  return cachedSeedCatalog;
}

async function seedInitialData(): Promise<void> {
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
      jazzcash_account_details: 'JazzCash / EasyPaisa Merchant Â· 0300-8452910 (TRS Textiles)',
    };
    for (const [key, value] of Object.entries(defaults)) {
      await SiteSettingModel.updateOne({ key }, { $setOnInsert: { key, value } }, { upsert: true });
    }
    const existingProductCount = await ProductModel.countDocuments();
    if (existingProductCount === 0 && process.env.ALLOW_PRODUCT_RESEED === 'true') {
      const seed = getSeedCatalog();
      if (seed.products.length > 0) {
        await ProductModel.insertMany(seed.products, { ordered: false }).catch(() => {});
        const maxId = seed.products.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0);
        await CounterModel.updateOne(
          { _id: 'products' },
          { $max: { seq: maxId } },
          { upsert: true }
        );
        console.info('[TRS MongoDB] Re-seeded ' + seed.products.length + ' products (collection was empty).');
      }
    }
    return;
  }

  const seed = getSeedCatalog();

  await CategoryModel.insertMany(seed.categories);
  await SubcategoryModel.insertMany(seed.subcategories);
  await BrandModel.insertMany(seed.brands);
  await ProductModel.insertMany(seed.products);
  await BannerModel.insertMany(seed.banners);
  await CouponModel.insertMany(seed.coupons);
  if (seed.reviews.length > 0) {
    await ReviewModel.insertMany(seed.reviews);
  }
  await SiteSettingModel.insertMany(
    Object.entries(seed.settings).map(([key, value]) => ({ key, value }))
  );

  // Sync numeric sequence counters to match seeded IDs
  const counters: [string, number][] = [
    ['categories', seed.categories.length],
    ['subcategories', seed.subcategories.length],
    ['brands', seed.brands.length],
    ['products', seed.products.length],
    ['banners', seed.banners.length],
    ['coupons', seed.coupons.length],
    ['reviews', seed.reviews.length],
  ];
  for (const [name, seq] of counters) {
    await CounterModel.updateOne({ _id: name }, { $set: { seq } }, { upsert: true });
  }

  console.info('[TRS MongoDB] Seeded initial catalog (3 categories, 38 subcategories, 23 products).');
}



