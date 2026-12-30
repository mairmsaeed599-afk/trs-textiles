import { GoogleGenAI } from '@google/genai';
import { getSeedCatalog, isDbConnected } from './db.js';
import {
  CategoryModel,
  CouponModel,
  ProductModel,
  SiteSettingModel,
  SubcategoryModel,
} from './models.js';

export interface AssistantHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

export interface SuggestedProductCard {
  id: number;
  name: string;
  slug: string;
  sku: string;
  fabric_type: string;
  category_name: string;
  price: number;
  discount_price: number | null;
  stock_quantity: number;
  image: string;
}

export interface AssistantResponsePayload {
  reply: string;
  products: SuggestedProductCard[];
  quickReplies: string[];
  suggestedRoute: string;
}

const ALLOWED_ROUTES = new Set([
  '',
  '/products',
  '/category/men',
  '/category/women',
  '/category/kids',
  '/new-arrivals',
  '/featured',
  '/sale',
  '/track-order',
  '/shipping-return-policy',
  '/contact',
  '/about',
]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'AI Assistant is not configured yet. Please ensure GEMINI_API_KEY is set in Settings > Secrets.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function getStoreContextSnapshot(currentPath?: string) {
  const today = new Date().toISOString().slice(0, 10);

  let settings: Record<string, string> = {};
  let categories: { id: number; name: string; slug: string; description: string }[];
  let subcategories: { id: number; category_id: number; name: string; slug: string }[];
  let productRows: {
    id: number;
    name: string;
    slug: string;
    sku: string;
    description: string;
    fabric_type: string;
    fabric_details: string;
    category_id: number;
    subcategory_id: number | null;
    price: number;
    discount_price: number | null;
    colors: string[];
    sizes: string[];
    images: string[];
    stock_quantity: number;
    is_featured: boolean;
    is_new_arrival: boolean;
  }[];
  let activeCoupons: {
    code: string;
    description: string;
    discount_type: string;
    discount_value: number;
    min_order_amount: number;
  }[];

  if (!isDbConnected()) {
    const seed = getSeedCatalog();
    settings = { ...seed.settings };
    categories = seed.categories;
    subcategories = seed.subcategories;
    productRows = seed.products;
    activeCoupons = seed.coupons;
  } else {
    const [settingsRows, dbCats, dbSubs, dbProds, dbCoupons] = await Promise.all([
      SiteSettingModel.find().lean(),
      CategoryModel.find({ is_active: true }).sort({ sort_order: 1, name: 1 }).lean(),
      SubcategoryModel.find({ is_active: true }).sort({ sort_order: 1, name: 1 }).lean(),
      ProductModel.find({ status: 'active' })
        .sort({ is_featured: -1, is_new_arrival: -1, id: 1 })
        .limit(60)
        .lean(),
      CouponModel.find({
        is_active: true,
        $expr: { $lt: ['$used_count', '$max_uses'] },
        $or: [{ expires_at: '' }, { expires_at: { $gte: today } }],
      })
        .sort({ id: -1 })
        .limit(5)
        .lean(),
    ]);
    for (const row of settingsRows) settings[row.key] = row.value;
    categories = dbCats;
    subcategories = dbSubs;
    productRows = dbProds;
    activeCoupons = dbCoupons;
  }

  const catById = new Map(categories.map((c) => [c.id, c]));
  const subById = new Map(subcategories.map((s) => [s.id, s]));

  const productMap = new Map<string, SuggestedProductCard>();
  const catalogLines: string[] = [];

  for (const row of productRows) {
    const cat = catById.get(row.category_id);
    const sub = row.subcategory_id !== null ? subById.get(row.subcategory_id) : undefined;
    const categoryName = cat?.name || '';
    const subcategoryName = sub?.name || '';
    const images = Array.isArray(row.images) ? row.images : [];
    const colors = Array.isArray(row.colors) ? row.colors : [];
    const sizes = Array.isArray(row.sizes) ? row.sizes : [];
    const price = Number(row.price);
    const discountPrice =
      row.discount_price !== null && Number(row.discount_price) > 0
        ? Number(row.discount_price)
        : null;
    const stock = Number(row.stock_quantity || 0);
    const slug = String(row.slug);

    productMap.set(slug, {
      id: Number(row.id),
      name: String(row.name),
      slug,
      sku: String(row.sku),
      fabric_type: String(row.fabric_type || ''),
      category_name: categoryName,
      price,
      discount_price: discountPrice,
      stock_quantity: stock,
      image: images[0] || '',
    });

    const priceText = discountPrice
      ? `Rs. ${discountPrice.toLocaleString()} (was Rs. ${price.toLocaleString()} - ON SALE)`
      : `Rs. ${price.toLocaleString()}`;
    const flags = [
      row.is_featured ? 'Featured' : '',
      row.is_new_arrival ? 'New Arrival' : '',
      stock > 0 ? `In Stock (${stock})` : 'Out of Stock',
    ]
      .filter(Boolean)
      .join(', ');

    catalogLines.push(
      `- [${slug}] ${row.name} | SKU: ${row.sku} | ${categoryName} > ${subcategoryName} | Fabric: ${row.fabric_type} | ${priceText} | Colors: ${colors.join(', ') || 'Standard'} | Sizes/Cut: ${sizes.join(', ') || 'Unstitched'} | ${flags}`
    );
  }

  let viewingProductInfo = '';
  if (currentPath && currentPath.startsWith('/product/')) {
    const slug = decodeURIComponent(currentPath.replace('/product/', '').split(/[?#]/)[0] || '');
    const match = productRows.find((r) => String(r.slug) === slug);
    if (match) {
      const cat = catById.get(match.category_id);
      const sub = match.subcategory_id !== null ? subById.get(match.subcategory_id) : undefined;
      viewingProductInfo = `\nCUSTOMER IS CURRENTLY VIEWING PRODUCT:\nName: ${match.name} (slug: ${match.slug}, SKU: ${match.sku})\nCategory: ${cat?.name || ''} > ${sub?.name || ''}\nFabric: ${match.fabric_type}\nDetails: ${match.fabric_details}\nDescription: ${match.description}\nPrice: Rs. ${Number(match.discount_price || match.price).toLocaleString()}\n`;
    }
  }

  const freeThreshold = Number(settings.free_shipping_threshold || 5000);
  const stdShipping = Number(settings.standard_shipping_fee || 250);

  const subLines = subcategories
    .map((s) => {
      const cat = catById.get(s.category_id);
      return cat ? `${cat.name}: ${s.name}` : null;
    })
    .filter(Boolean);

  const systemInstruction = `You are the official **TRS AI Assistant** (Fabric & Shopping Concierge) for **${settings.store_name || 'TRS TEXTILES'}** — a premium online-only Pakistani heritage textile & unstitched fabrics brand.

PERSONALITY & LANGUAGE RULES:
1. Be warm, refined, polite, and genuinely helpful — like a senior Pakistani luxury fabric advisor.
2. AUTOMATICALLY match the customer's language:
   - If the customer writes in Roman Urdu (e.g., "garmi k liye konsa kapra best hai", "price batao", "cod hai?"), reply in natural, polite Roman Urdu.
   - If the customer writes in Urdu script, reply in Urdu script.
   - If the customer writes in English, reply in clear, polished English.
3. Keep answers concise, well-structured, and easy to scan (use short paragraphs or clean bullet points with "•"). Do NOT write long essays or markdown tables.
4. NEVER invent products, prices, or promo codes that are not listed in the live catalog below. Always cite exact prices in PKR (Rs.) from the catalog.
5. TRS TEXTILES is 100% online-only delivering nationwide across Pakistan (no physical walk-in store/shop address).

OFFICIAL STORE INFORMATION:
- Brand: ${settings.store_name || 'TRS TEXTILES'} (${settings.tagline || 'Premium Unstitched Fabrics'})
- WhatsApp Support: ${settings.whatsapp_number || '+92 300 845 2910'}
- Official Email: ${settings.support_email || 'trstextileofficial@gmail.com'}
- Instagram: @trstextile.store (${settings.instagram_url || 'https://www.instagram.com/trs_textile'})
- TikTok: @trstextile.store (${settings.tiktok_url || 'https://www.tiktok.com/@trstextile.store'})
- Shipping Policy: Nationwide delivery across Pakistan (2–5 working days). FREE delivery on orders of Rs. ${freeThreshold.toLocaleString()} or above; flat Rs. ${stdShipping.toLocaleString()} delivery fee below that.
- Payment Methods: Cash on Delivery (COD), Bank Transfer (IBFT / Raast), and JazzCash / EasyPaisa (customers can upload payment screenshot & transaction reference during checkout).
- Return & Exchange Policy: 7-day easy exchange/return for unused, unwashed, uncut fabrics in original packaging.
- Order Tracking: Customers can track their order anytime at the "Track Order" page (/track-order) using their Order Number (e.g., TRS-2026-xxxxxx) and their phone number or email.

UNSTITCHED CUTTING & FABRIC GUIDE:
- Men's Unstitched Suit: Standard 4.5 meters cutting (56–58" width), comfortably fits Small to XXL Shalwar Kameez.
  • Summer: Egyptian Cotton, Cotton Lawn, Soft Wash & Wear, Light Boski.
  • All-Season / Formal / Wedding: Premium Boski, Fine Blended Suiting, Karandi.
  • Winter: Heavy Khaddar, Wool / Pashmina Blend, Winter Marina, Cotton Karandi.
- Women's Unstitched 3-Piece: Typically Shirt (2.5–3m), Trouser (2.5m), and Dupatta (2.5m).
  • Summer: Embroidered & Printed Lawn, Swiss Voile, Chiffon Dupatta suits.
  • Festive / Formal: Velvet, Jacquard, Embroidered Chiffon, Silk blends.
  • Winter: Winter Khaddar, Linen, Marina, Karandi with Shawl.
- Kids' Collection: Available in comfortable seasonal cotton/lawn/khaddar fabrics (age sizes typically 2–4Y, 5–7Y, 8–10Y, 11–13Y or unstitched junior cuts).

ACTIVE DEPARTMENTS:
${categories.map((c) => `- ${c.name} (/category/${c.slug}): ${c.description}`).join('\n')}

SUBCATEGORIES:
${subLines.join(' | ')}

ACTIVE PROMO CODES:
${
  activeCoupons.length > 0
    ? activeCoupons
        .map(
          (cp) =>
            `- ${cp.code}: ${cp.discount_type === 'percentage' ? `${cp.discount_value}% OFF` : `Rs. ${cp.discount_value} OFF`} (Min order Rs. ${cp.min_order_amount.toLocaleString()}) ${cp.description}`
        )
        .join('\n')
    : '- Check our /sale page for current seasonal discounts.'
}

LIVE ACTIVE PRODUCT CATALOG (Use exact [slug] values in recommended_slugs):
${catalogLines.join('\n')}
${viewingProductInfo}
OUTPUT REQUIREMENTS (JSON):
- "reply": Your helpful response text (plain text with line breaks and "•" bullets, no markdown links or code fences).
- "recommended_slugs": Up to 3 exact product slugs from the LIVE ACTIVE PRODUCT CATALOG above that best match the customer's question. Return [] if the question is purely about shipping/tracking/returns and no product recommendation is needed.
- "quick_replies": 2 to 3 very short clickable follow-up questions/prompts (under 5 words each, matching the language of your reply).
- "suggested_route": Optional single route shortcut if genuinely helpful (must be one of: "", "/products", "/category/men", "/category/women", "/category/kids", "/new-arrivals", "/sale", "/track-order", "/shipping-return-policy", "/contact").`;

  return { systemInstruction, productMap };
}

function isTransientError(err: unknown): boolean {
  const status = Number(
    (err as { status?: number; statusCode?: number })?.status ||
      (err as { statusCode?: number })?.statusCode ||
      0
  );
  if (status === 500 || status === 502 || status === 503 || status === 504) return true;
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    msg.includes('timeout') ||
    msg.includes('network') ||
    msg.includes('econnreset') ||
    msg.includes('unavailable')
  );
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runFabricConcierge(params: {
  message: string;
  history?: AssistantHistoryItem[];
  currentPath?: string;
}): Promise<AssistantResponsePayload> {
  const ai = getGeminiClient();
  const { systemInstruction, productMap } = await getStoreContextSnapshot(params.currentPath);

  const cleanHistory = (params.history || [])
    .slice(-8)
    .filter(
      (item) =>
        item &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.text === 'string' &&
        item.text.trim()
    )
    .map((item) => `${item.role === 'user' ? 'Customer' : 'TRS AI'}: ${item.text.trim().slice(0, 600)}`);

  const promptParts: string[] = [];
  if (params.currentPath) {
    promptParts.push(`Customer is browsing page: ${params.currentPath}`);
  }
  if (cleanHistory.length > 0) {
    promptParts.push(`Recent conversation:\n${cleanHistory.join('\n')}`);
  }
  promptParts.push(`Latest Customer Message:\n${params.message.trim()}`);
  const fullPrompt = promptParts.join('\n\n');

  const responseSchema = {
    type: 'object',
    properties: {
      reply: {
        type: 'string',
        description: 'Warm, concise answer matching the customer language (English, Roman Urdu, or Urdu).',
      },
      recommended_slugs: {
        type: 'array',
        items: { type: 'string' },
        description: 'Up to 3 exact product slugs from the live catalog matching the query.',
      },
      quick_replies: {
        type: 'array',
        items: { type: 'string' },
        description: '2 to 3 short follow-up prompt chips in the same language as the reply.',
      },
      suggested_route: {
        type: 'string',
        description: 'Optional storefront route shortcut or empty string.',
      },
    },
    required: ['reply', 'recommended_slugs', 'quick_replies', 'suggested_route'],
  };

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: fullPrompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: responseSchema,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('The AI assistant returned an empty response. Please try again.');
      }

      let parsed: {
        reply?: string;
        recommended_slugs?: string[];
        quick_replies?: string[];
        suggested_route?: string;
      };
      try {
        parsed = JSON.parse(rawText);
      } catch {
        return {
          reply: rawText,
          products: [],
          quickReplies: [],
          suggestedRoute: '',
        };
      }

      const reply = String(parsed.reply || '').trim();
      if (!reply) {
        throw new Error('The AI assistant returned an empty message. Please try again.');
      }

      const seenSlugs = new Set<string>();
      const products: SuggestedProductCard[] = [];
      for (const slug of Array.isArray(parsed.recommended_slugs) ? parsed.recommended_slugs : []) {
        const cleanSlug = String(slug || '').trim();
        if (!cleanSlug || seenSlugs.has(cleanSlug)) continue;
        const card = productMap.get(cleanSlug);
        if (card) {
          seenSlugs.add(cleanSlug);
          products.push(card);
          if (products.length >= 3) break;
        }
      }

      const quickReplies = (Array.isArray(parsed.quick_replies) ? parsed.quick_replies : [])
        .map((q) => String(q || '').trim())
        .filter((q) => q.length > 0 && q.length <= 45)
        .slice(0, 3);

      const rawRoute = String(parsed.suggested_route || '').trim();
      const suggestedRoute = ALLOWED_ROUTES.has(rawRoute) ? rawRoute : '';

      return {
        reply,
        products,
        quickReplies,
        suggestedRoute,
      };
    } catch (err) {
      lastError = err;
      if (attempt < 2 && isTransientError(err)) {
        await sleep(500 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Unable to reach AI assistant right now.');
}
