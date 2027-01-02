import mongoose, { Schema, type Model } from 'mongoose';

export function nowIso(): string {
  return new Date().toISOString();
}

// ============================================================================
// AUTO-INCREMENT COUNTER (Preserves clean numeric `id` across all APIs)
// ============================================================================

interface CounterDoc {
  _id: string;
  seq: number;
}

const counterSchema = new Schema<CounterDoc>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false }
);

export const CounterModel: Model<CounterDoc> =
  mongoose.models.Counter || mongoose.model<CounterDoc>('Counter', counterSchema);

export async function getNextSequence(name: string): Promise<number> {
  const doc = await CounterModel.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  ).lean();
  return Number(doc?.seq || 1);
}

// ============================================================================
// USERS
// ============================================================================

export interface UserDoc {
  id: number;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  role: 'customer' | 'admin';
  address: string;
  city: string;
  postal_code: string;
  is_active: boolean;
  reset_token_hash: string | null;
  reset_token_expires: number | null;
  created_at: string;
}

const userSchema = new Schema<UserDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, default: '' },
    password_hash: { type: String, required: true },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer', index: true },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    postal_code: { type: String, default: '' },
    is_active: { type: Boolean, default: true },
    reset_token_hash: { type: String, default: null },
    reset_token_expires: { type: Number, default: null },
    created_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);

export const UserModel: Model<UserDoc> =
  mongoose.models.User || mongoose.model<UserDoc>('User', userSchema);

// ============================================================================
// CATEGORIES
// ============================================================================

export interface CategoryDoc {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

const categorySchema = new Schema<CategoryDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: '' },
    image_url: { type: String, default: '' },
    sort_order: { type: Number, default: 0 },
    is_active: { type: Boolean, default: true },
    created_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);

export const CategoryModel: Model<CategoryDoc> =
  mongoose.models.Category || mongoose.model<CategoryDoc>('Category', categorySchema);

// ============================================================================
// SUBCATEGORIES
// ============================================================================

export interface SubcategoryDoc {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

const subcategorySchema = new Schema<SubcategoryDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    category_id: { type: Number, required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: '' },
    image_url: { type: String, default: '' },
    sort_order: { type: Number, default: 0 },
    is_active: { type: Boolean, default: true },
    created_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);
subcategorySchema.index({ category_id: 1, name: 1 }, { unique: true });

export const SubcategoryModel: Model<SubcategoryDoc> =
  mongoose.models.Subcategory || mongoose.model<SubcategoryDoc>('Subcategory', subcategorySchema);

// ============================================================================
// BRANDS
// ============================================================================

export interface BrandDoc {
  id: number;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

const brandSchema = new Schema<BrandDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: '' },
    is_active: { type: Boolean, default: true },
    created_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);

export const BrandModel: Model<BrandDoc> =
  mongoose.models.Brand || mongoose.model<BrandDoc>('Brand', brandSchema);

// ============================================================================
// PRODUCTS
// ============================================================================

export interface ProductDoc {
  id: number;
  name: string;
  slug: string;
  sku: string;
  description: string;
  fabric_type: string;
  fabric_details: string;
  category_id: number;
  subcategory_id: number | null;
  brand_id: number | null;
  price: number;
  discount_price: number | null;
  colors: string[];
  sizes: string[];
  images: string[];
  stock_quantity: number;
  status: 'active' | 'draft' | 'out_of_stock';
  is_featured: boolean;
  is_new_arrival: boolean;
  free_shipping: boolean;
  created_at: string;
  updated_at: string;
}

const productSchema = new Schema<ProductDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    description: { type: String, default: '' },
    fabric_type: { type: String, default: '' },
    fabric_details: { type: String, default: '' },
    category_id: { type: Number, required: true, index: true },
    subcategory_id: { type: Number, default: null, index: true },
    brand_id: { type: Number, default: null, index: true },
    price: { type: Number, required: true },
    discount_price: { type: Number, default: null },
    colors: { type: [String], default: [] },
    sizes: { type: [String], default: [] },
    images: { type: [String], default: [] },
    stock_quantity: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'draft', 'out_of_stock'], default: 'active', index: true },
    is_featured: { type: Boolean, default: false },
    is_new_arrival: { type: Boolean, default: false },
    free_shipping: { type: Boolean, default: false },
    created_at: { type: String, default: nowIso },
    updated_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);

export const ProductModel: Model<ProductDoc> =
  mongoose.models.Product || mongoose.model<ProductDoc>('Product', productSchema);

// ============================================================================
// CART ITEMS
// ============================================================================

export interface CartItemDoc {
  id: number;
  user_id: number;
  product_id: number;
  quantity: number;
  selected_color: string;
  selected_size: string;
  created_at: string;
}

const cartItemSchema = new Schema<CartItemDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    user_id: { type: Number, required: true, index: true },
    product_id: { type: Number, required: true, index: true },
    quantity: { type: Number, default: 1 },
    selected_color: { type: String, default: '' },
    selected_size: { type: String, default: '' },
    created_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);
cartItemSchema.index(
  { user_id: 1, product_id: 1, selected_color: 1, selected_size: 1 },
  { unique: true }
);

export const CartItemModel: Model<CartItemDoc> =
  mongoose.models.CartItem || mongoose.model<CartItemDoc>('CartItem', cartItemSchema);

// ============================================================================
// WISHLIST ITEMS
// ============================================================================

export interface WishlistItemDoc {
  id: number;
  user_id: number;
  product_id: number;
  created_at: string;
}

const wishlistItemSchema = new Schema<WishlistItemDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    user_id: { type: Number, required: true, index: true },
    product_id: { type: Number, required: true, index: true },
    created_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);
wishlistItemSchema.index({ user_id: 1, product_id: 1 }, { unique: true });

export const WishlistItemModel: Model<WishlistItemDoc> =
  mongoose.models.WishlistItem || mongoose.model<WishlistItemDoc>('WishlistItem', wishlistItemSchema);

// ============================================================================
// ORDERS (with embedded items array)
// ============================================================================

export interface OrderItemSubdoc {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_image: string;
  sku: string;
  selected_color: string;
  selected_size: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  free_shipping?: boolean;
}

export interface OrderDoc {
  id: number;
  order_number: string;
  user_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  city: string;
  postal_code: string;
  notes: string;
  payment_method: 'cod' | 'bank_transfer' | 'jazzcash_easypaisa' | 'card_gateway';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  order_status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  subtotal: number;
  discount_amount: number;
  shipping_cost: number;
  total_amount: number;
  coupon_code: string;
  tracking_number: string;
  payment_reference: string;
  payment_receipt_url: string;
  items: OrderItemSubdoc[];
  created_at: string;
  updated_at: string;
}

const orderItemSchema = new Schema<OrderItemSubdoc>(
  {
    id: { type: Number, required: true },
    order_id: { type: Number, required: true },
    product_id: { type: Number, default: null },
    product_name: { type: String, required: true },
    product_image: { type: String, default: '' },
    sku: { type: String, default: '' },
    selected_color: { type: String, default: '' },
    selected_size: { type: String, default: '' },
    unit_price: { type: Number, required: true },
    quantity: { type: Number, required: true },
    line_total: { type: Number, required: true },
    free_shipping: { type: Boolean, default: false },
  },
  { _id: false }
);

const orderSchema = new Schema<OrderDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    order_number: { type: String, required: true, unique: true, index: true },
    user_id: { type: Number, default: null, index: true },
    customer_name: { type: String, required: true },
    customer_email: { type: String, required: true },
    customer_phone: { type: String, required: true },
    shipping_address: { type: String, required: true },
    city: { type: String, required: true },
    postal_code: { type: String, default: '' },
    notes: { type: String, default: '' },
    payment_method: {
      type: String,
      enum: ['cod', 'bank_transfer', 'jazzcash_easypaisa', 'card_gateway'],
      default: 'cod',
    },
    payment_status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    order_status: {
      type: String,
      enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
    subtotal: { type: Number, required: true },
    discount_amount: { type: Number, default: 0 },
    shipping_cost: { type: Number, default: 0 },
    total_amount: { type: Number, required: true },
    coupon_code: { type: String, default: '' },
    tracking_number: { type: String, default: '' },
    payment_reference: { type: String, default: '' },
    payment_receipt_url: { type: String, default: '' },
    items: { type: [orderItemSchema], default: [] },
    created_at: { type: String, default: nowIso },
    updated_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);

export const OrderModel: Model<OrderDoc> =
  mongoose.models.Order || mongoose.model<OrderDoc>('Order', orderSchema);

// ============================================================================
// COUPONS
// ============================================================================

export interface CouponDoc {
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
}

const couponSchema = new Schema<CouponDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    description: { type: String, default: '' },
    discount_type: { type: String, enum: ['percentage', 'fixed'], default: 'percentage' },
    discount_value: { type: Number, required: true },
    min_order_amount: { type: Number, default: 0 },
    max_uses: { type: Number, default: 500 },
    used_count: { type: Number, default: 0 },
    expires_at: { type: String, default: '' },
    is_active: { type: Boolean, default: true },
    created_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);

export const CouponModel: Model<CouponDoc> =
  mongoose.models.Coupon || mongoose.model<CouponDoc>('Coupon', couponSchema);

// ============================================================================
// BANNERS
// ============================================================================

export interface BannerDoc {
  id: number;
  title: string;
  subtitle: string;
  badge_text: string;
  cta_text: string;
  cta_link: string;
  image_url: string;
  mobile_image_url?: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

const bannerSchema = new Schema<BannerDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    badge_text: { type: String, default: '' },
    cta_text: { type: String, default: 'Shop Now' },
    cta_link: { type: String, default: '/products' },
    image_url: { type: String, required: true },
    mobile_image_url: { type: String, default: '' },
    sort_order: { type: Number, default: 1 },
    is_active: { type: Boolean, default: true },
    created_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);

export const BannerModel: Model<BannerDoc> =
  mongoose.models.Banner || mongoose.model<BannerDoc>('Banner', bannerSchema);

// ============================================================================
// REVIEWS
// ============================================================================

export interface ReviewDoc {
  id: number;
  product_id: number;
  user_id: number | null;
  customer_name: string;
  rating: number;
  title: string;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

const reviewSchema = new Schema<ReviewDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    product_id: { type: Number, required: true, index: true },
    user_id: { type: Number, default: null },
    customer_name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: '' },
    comment: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    created_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);

export const ReviewModel: Model<ReviewDoc> =
  mongoose.models.Review || mongoose.model<ReviewDoc>('Review', reviewSchema);

// ============================================================================
// CONTACT INQUIRIES
// ============================================================================

export interface ContactInquiryDoc {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'new' | 'in_progress' | 'resolved';
  admin_notes: string;
  created_at: string;
}

const contactInquirySchema = new Schema<ContactInquiryDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: '' },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ['new', 'in_progress', 'resolved'], default: 'new' },
    admin_notes: { type: String, default: '' },
    created_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);

export const ContactInquiryModel: Model<ContactInquiryDoc> =
  mongoose.models.ContactInquiry ||
  mongoose.model<ContactInquiryDoc>('ContactInquiry', contactInquirySchema);

// ============================================================================
// SITE SETTINGS
// ============================================================================

export interface SiteSettingDoc {
  key: string;
  value: string;
}

const siteSettingSchema = new Schema<SiteSettingDoc>(
  {
    key: { type: String, required: true, unique: true, index: true },
    value: { type: String, default: '' },
  },
  { versionKey: false }
);

export const SiteSettingModel: Model<SiteSettingDoc> =
  mongoose.models.SiteSetting || mongoose.model<SiteSettingDoc>('SiteSetting', siteSettingSchema);

// ============================================================================
// NEWSLETTER SUBSCRIBERS
// ============================================================================

export interface NewsletterSubscriberDoc {
  id: number;
  email: string;
  created_at: string;
}

const newsletterSchema = new Schema<NewsletterSubscriberDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    created_at: { type: String, default: nowIso },
  },
  { versionKey: false }
);

export const NewsletterSubscriberModel: Model<NewsletterSubscriberDoc> =
  mongoose.models.NewsletterSubscriber ||
  mongoose.model<NewsletterSubscriberDoc>('NewsletterSubscriber', newsletterSchema);

export interface OtpCodeDoc {
  email: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  used: boolean;
  createdAt: Date;
}

const otpCodeSchema = new Schema<OtpCodeDoc>({
  email: { type: String, required: true, index: true },
  codeHash: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  attempts: { type: Number, default: 0 },
  used: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export const OtpCodeModel: Model<OtpCodeDoc> =
  mongoose.models.OtpCode || mongoose.model<OtpCodeDoc>('OtpCode', otpCodeSchema);
