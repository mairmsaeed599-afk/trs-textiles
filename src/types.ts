export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  address: string;
  city: string;
  postal_code: string;
}

export interface Subcategory {
  id: number;
  category_id: number;
  category_name?: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  mobile_image_url?: string | null;
  sort_order: number;
  is_active: boolean;
  product_count?: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  mobile_image_url?: string | null;
  sort_order: number;
  is_active: boolean;
  product_count?: number;
  subcategories: Subcategory[];
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  product_count?: number;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  sku: string;
  description: string;
  fabric_type: string;
  fabric_details: string;
  category_id: number;
  subcategory_id: number;
  brand_id: number | null;
  category_name?: string;
  category_slug?: string;
  subcategory_name?: string;
  subcategory_slug?: string;
  brand_name?: string;
  free_shipping?: boolean;
  price: number;
  discount_price: number | null;
  colors: string[];
  sizes: string[];
  images: string[];
  stock_quantity: number;
  status: 'active' | 'draft' | 'out_of_stock';
  is_featured: boolean;
  is_new_arrival: boolean;
  avg_rating?: number | null;
  review_count?: number;
  created_at?: string;
}

export interface Banner {
  id: number;
  title: string;
  subtitle: string;
  badge_text: string;
  cta_text: string;
  cta_link: string;
  image_url: string;
  mobile_image_url?: string | null;
  sort_order: number;
  is_active: boolean | number;
}

export interface CartItem {
  id: number | string;
  product_id: number;
  quantity: number;
  selected_color: string;
  selected_size: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  discount_price: number | null;
  image: string;
  stock_quantity: number;
  fabric_type: string;
  free_shipping?: boolean;
}

export interface OrderItem {
  id?: number;
  product_id: number;
  product_name: string;
  product_image: string;
  sku: string;
  selected_color: string;
  selected_size: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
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
  payment_reference?: string;
  payment_receipt_url?: string;
  created_at: string;
  items?: OrderItem[];
}

export interface NewsletterSubscriber {
  id: number;
  email: string;
  created_at: string;
}

export interface Review {
  id: number;
  product_id: number;
  product_name?: string;
  product_sku?: string;
  customer_name: string;
  rating: number;
  title: string;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface Coupon {
  id: number;
  code: string;
  description: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_uses: number;
  used_count: number;
  expires_at: string;
  is_active: boolean | number;
}

export interface ContactInquiry {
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

export interface StorefrontData {
  categories: Category[];
  banners: Banner[];
  brands: Brand[];
  featuredProducts: Product[];
  newArrivals: Product[];
  saleProducts: Product[];
  settings: Record<string, string>;
}
