import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Layers,
  Award,
  Boxes,
  ShoppingCart,
  Users,
  CreditCard,
  Tag,
  Image as ImageIcon,
  MessageSquare,
  Mail,
  Settings,
  Plus,
  Edit3,
  Trash2,
  Upload,
  LogOut,
  ExternalLink,
  ShieldCheck,
  Download,
  Newspaper,
  Search,
  Printer,
  X,
  AlertTriangle,
} from 'lucide-react';
import { apiRequest, formatPKR, getAuthToken } from '../../api';
import { useStore } from '../../context/StoreContext';
import type {
  Product,
  Category,
  Subcategory,
  Brand,
  Order,
  Coupon,
  Banner,
  Review,
  ContactInquiry,
  NewsletterSubscriber,
  User,
} from '../../types';
import { SafeImage } from '../../components/SafeImage';
import { InvoiceModal } from '../../components/InvoiceModal';
import {
  AdminCategoriesSection,
  AdminSubcategoriesSection,
  AdminBrandsSection,
  AdminCustomersSection,
  AdminCouponsSection,
  AdminBannersSection,
  AdminReviewsSection,
  AdminInquiriesSection,
  AdminNewsletterSection,
  AdminSettingsSection,
  type AdminCustomer,
} from './AdminCatalogAndStore';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'subcategories'
  | 'brands'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'payments'
  | 'coupons'
  | 'banners'
  | 'reviews'
  | 'inquiries'
  | 'newsletter'
  | 'settings';

interface AdminStats {
  totalSales: number;
  paidRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  totalCustomers: number;
  totalProducts: number;
  totalCategories: number;
  totalSubcategories: number;
  openInquiries: number;
}

interface ConfirmModalState {
  title: string;
  message: string;
  onConfirm: () => Promise<void>;
}

const ADMIN_PAGE_SIZE = 12;

export function AdminDashboard() {
  const { user, authReady, setSession, logout, refreshStorefront, showToast } = useStore();

  const [adminStatus, setAdminStatus] = useState<{
    needsSetup: boolean;
    envConfigured: boolean;
  } | null>(null);
  const [dbHealth, setDbHealth] = useState<{
    ok: boolean;
    database: string;
    message: string;
  } | null>(null);

  // Admin auth / first-run setup form
  const [setupName, setSetupName] = useState('TRS Textiles Admin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [adminAuthMode, setAdminAuthMode] = useState<'login' | 'forgot-request' | 'forgot-reset'>('login');
  const [adminResetCode, setAdminResetCode] = useState('');
  const [adminNewPassword, setAdminNewPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [adminResetInfo, setAdminResetInfo] = useState('');
  const [adminResetCooldown, setAdminResetCooldown] = useState(0);

  useEffect(() => {
    if (adminResetCooldown <= 0) return;
    const t = setTimeout(() => setAdminResetCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [adminResetCooldown]);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [lowStock, setLowStock] = useState<{ id: number; name: string; sku: string; stock_quantity: number; fabric_type: string }[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<{ name: string; product_count: number; total_stock: number }[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loadingData, setLoadingData] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);

  // Filters & Pagination
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState('');
  const [productPage, setProductPage] = useState(1);

  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'low' | 'out'>('all');
  const [inventoryPage, setInventoryPage] = useState(1);

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [orderPage, setOrderPage] = useState(1);

  // Modals (Confirmation, Invoice, Receipt Preview)
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);

  const requestConfirm = useCallback(
    (title: string, message: string, onConfirm: () => Promise<void>) => {
      setConfirmModal({ title, message, onConfirm });
    },
    []
  );

  // Product Editor state
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [pForm, setPForm] = useState({
    name: '',
    sku: '',
    description: '',
    fabric_type: '',
    fabric_details: '',
    category_id: 1,
    subcategory_id: 1,
    brand_id: 1,
    price: 4500,
    discount_price: '',
    colors: 'Ivory, Navy',
    sizes: 'Unstitched (4.5m)',
    images: '/assets/images/men_boski_cotton_1797405948350.jpg',
    stock_quantity: 25,
    status: 'active' as 'active' | 'draft' | 'out_of_stock',
    is_featured: false,
    is_new_arrival: true,
  });

  useEffect(() => {
    apiRequest<{ ok: boolean; database: string; message: string }>('/api/health')
      .then((health) => {
        setDbHealth(health);
        if (health.ok) {
          return apiRequest<{ needsSetup: boolean; envConfigured: boolean }>('/api/auth/admin-status')
            .then((res) => setAdminStatus(res))
            .catch(() => setAdminStatus({ needsSetup: false, envConfigured: false }));
        }
        setAdminStatus({ needsSetup: false, envConfigured: false });
      })
      .catch(() => {
        setDbHealth({
          ok: false,
          database: 'mongodb_not_configured',
          message: 'MongoDB is not connected yet.',
        });
        setAdminStatus({ needsSetup: false, envConfigured: false });
      });
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoadingData(true);
    try {
      const [
        statsRes,
        prodRes,
        catRes,
        subRes,
        brandRes,
        ordRes,
        custRes,
        coupRes,
        banRes,
        revRes,
        inqRes,
        newsRes,
        setRes,
      ] = await Promise.all([
        apiRequest<{
          stats: AdminStats;
          lowStockProducts: { id: number; name: string; sku: string; stock_quantity: number; fabric_type: string }[];
          categoryBreakdown: { name: string; product_count: number; total_stock: number }[];
        }>('/api/admin/stats'),
        apiRequest<{ products: Product[] }>('/api/admin/products'),
        apiRequest<{ categories: Category[] }>('/api/admin/categories'),
        apiRequest<{ subcategories: Subcategory[] }>('/api/admin/subcategories'),
        apiRequest<{ brands: Brand[] }>('/api/admin/brands'),
        apiRequest<{ orders: Order[] }>('/api/admin/orders'),
        apiRequest<{ customers: AdminCustomer[] }>('/api/admin/customers'),
        apiRequest<{ coupons: Coupon[] }>('/api/admin/coupons'),
        apiRequest<{ banners: Banner[] }>('/api/admin/banners'),
        apiRequest<{ reviews: Review[] }>('/api/admin/reviews'),
        apiRequest<{ inquiries: ContactInquiry[] }>('/api/admin/inquiries'),
        apiRequest<{ subscribers: NewsletterSubscriber[] }>('/api/admin/newsletter'),
        apiRequest<{ settings: Record<string, string> }>('/api/admin/settings'),
      ]);

      setStats(statsRes.stats);
      setLowStock(statsRes.lowStockProducts);
      setCategoryBreakdown(statsRes.categoryBreakdown);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
      setSubcategories(subRes.subcategories);
      setBrands(brandRes.brands);
      setOrders(ordRes.orders);
      setCustomers(custRes.customers);
      setCoupons(coupRes.coupons);
      setBanners(banRes.banners);
      setReviews(revRes.reviews);
      setInquiries(inqRes.inquiries);
      setSubscribers(newsRes.subscribers);
      setSettings(setRes.settings);
      await refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load admin data.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [user, refreshStorefront, showToast]);

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadAllAdminData();
    }
  }, [user, loadAllAdminData]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productCategoryFilter && String(p.category_id) !== productCategoryFilter) return false;
      if (productStatusFilter && p.status !== productStatusFilter) return false;
      if (
        q &&
        !`${p.name} ${p.sku} ${p.fabric_type} ${p.subcategory_name || ''}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, productSearch, productCategoryFilter, productStatusFilter]);

  const productTotalPages = Math.max(1, Math.ceil(filteredProducts.length / ADMIN_PAGE_SIZE));
  const pagedProducts = useMemo(
    () => filteredProducts.slice((productPage - 1) * ADMIN_PAGE_SIZE, productPage * ADMIN_PAGE_SIZE),
    [filteredProducts, productPage]
  );

  const filteredInventory = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    return products.filter((p) => {
      if (inventoryFilter === 'low' && !(p.stock_quantity > 0 && p.stock_quantity <= 20)) return false;
      if (inventoryFilter === 'out' && !(p.stock_quantity <= 0 || p.status === 'out_of_stock')) return false;
      if (q && !`${p.name} ${p.sku} ${p.fabric_type}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, inventorySearch, inventoryFilter]);

  const inventoryTotalPages = Math.max(1, Math.ceil(filteredInventory.length / ADMIN_PAGE_SIZE));
  const pagedInventory = useMemo(
    () => filteredInventory.slice((inventoryPage - 1) * ADMIN_PAGE_SIZE, inventoryPage * ADMIN_PAGE_SIZE),
    [filteredInventory, inventoryPage]
  );

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((ord) => {
      if (orderStatusFilter && ord.order_status !== orderStatusFilter) return false;
      if (
        q &&
        !`${ord.order_number} ${ord.customer_name} ${ord.customer_phone} ${ord.customer_email} ${ord.city} ${ord.tracking_number}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const orderTotalPages = Math.max(1, Math.ceil(filteredOrders.length / ADMIN_PAGE_SIZE));
  const pagedOrders = useMemo(
    () => filteredOrders.slice((orderPage - 1) * ADMIN_PAGE_SIZE, orderPage * ADMIN_PAGE_SIZE),
    [filteredOrders, orderPage]
  );

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      const headers: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
      const tok = getAuthToken();
      if (tok) headers['Authorization'] = `Bearer ${tok}`;
      const res = await fetch('/api/admin/export-zip', {
        credentials: 'include',
        headers,
      });
      if (!res.ok) {
        throw new Error('Project archive is not ready or access was denied.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'TRS.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('TRS.zip download started.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to download ZIP.', 'error');
    } finally {
      setDownloadingZip(false);
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await apiRequest<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      showToast('Image uploaded successfully.');
      return res.url;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
      return '';
    }
  };

  const handleAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/admin-bootstrap', {
        method: 'POST',
        body: JSON.stringify({ name: setupName, email: authEmail, password: authPassword }),
      });
      await setSession(res.token, res.user);
      setAdminStatus({ needsSetup: false, envConfigured: false });
      showToast('Administrator account created and secured.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: authEmail, password: authPassword }),
      });
      if (res.user.role !== 'admin') {
        setAuthError('This account does not have administrator privileges.');
        return;
      }
      await setSession(res.token, res.user);
      showToast('Signed in to TRS TEXTILES Admin.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAdminResetInfo('');
    if (!authEmail.trim()) {
      setAuthError('Please enter your administrator email.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ message?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: authEmail.trim() }),
      });
      setAdminAuthMode('forgot-reset');
      setAdminResetCooldown(45);
      setAdminResetInfo(res?.message || 'Reset code sent to your email.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to send reset code.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAdminResetInfo('');
    if (adminNewPassword.length < 8) {
      setAuthError('New password must be at least 8 characters long.');
      return;
    }
    if (adminNewPassword !== adminConfirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ message?: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: authEmail.trim(),
          code: adminResetCode.trim(),
          newPassword: adminNewPassword,
        }),
      });
      showToast(res?.message || 'Admin password updated.');
      setAdminAuthMode('login');
      setAdminResetCode('');
      setAdminNewPassword('');
      setAdminConfirmPassword('');
      setAuthPassword('');
      setAdminResetInfo('Password updated. Sign in with your new administrator password.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to reset password.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B1F3A] flex items-center justify-center p-4">
        <div className="bg-white border border-[#C9A227]/40 px-8 py-6 text-center space-y-2">
          <ShieldCheck className="w-8 h-8 text-[#C9A227] mx-auto" />
          <p className="text-xs uppercase tracking-widest text-[#0B1F3A]/70 font-semibold">
            Verifying Admin Session...
          </p>
        </div>
      </div>
    );
  }

  // Gate: MongoDB not configured yet — show clean setup guide + Complete Project ZIP download
  if (dbHealth && !dbHealth.ok) {
    return (
      <div className="min-h-screen bg-[#0B1F3A] flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-white border border-[#C9A227]/40 p-8 space-y-6">
          <div className="text-center space-y-2">
            <ShieldCheck className="w-10 h-10 text-[#C9A227] mx-auto" />
            <p className="text-xs uppercase tracking-widest text-[#A68218] font-semibold">
              TRS TEXTILES Studio
            </p>
            <h1 className="font-serif text-2xl font-semibold text-[#0B1F3A]">
              Project Archive &amp; MongoDB Setup
            </h1>
            <p className="text-xs text-[#0B1F3A]/70 leading-relaxed">
              Your complete TRS TEXTILES full-stack project (MongoDB + Mongoose backend, 15-module
              Admin Studio, AI Fabric Concierge, and all 38 subcategory + 23 product studio images)
              is packaged and ready to download.
            </p>
          </div>

          <div className="p-4 bg-[#FAF8F4] border border-[#E5E0D6] space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1F3A]">
              Download Complete Source ZIP
            </p>
            <p className="text-xs text-[#0B1F3A]/65 leading-relaxed">
              Includes full frontend, Express + Mongoose server, <code className="font-mono">README.md</code>,{' '}
              <code className="font-mono">.env.example</code>, and all studio imagery (secrets &amp;{' '}
              <code className="font-mono">node_modules</code> excluded).
            </p>
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={downloadingZip}
              className="w-full py-3 bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#16325B] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4 text-[#C9A227]" />
              {downloadingZip ? 'Preparing TRS.zip...' : 'Download TRS.zip (Complete Project)'}
            </button>
          </div>

          <div className="p-4 bg-amber-50/70 border border-amber-200/80 space-y-2 text-xs text-[#0B1F3A]/80">
            <p className="font-semibold text-[#0B1F3A]">To activate live database &amp; Admin login here:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Create a free cluster on MongoDB Atlas and copy your connection string.</li>
              <li>
                Add <code className="font-mono bg-white px-1 py-0.5 border border-amber-200">MONGODB_URI</code> in{' '}
                <strong>Settings &gt; Secrets</strong> (or in <code className="font-mono">.env</code> locally).
              </li>
              <li>Reload the app — TRS TEXTILES will auto-seed all collections and unlock Admin setup.</li>
            </ol>
          </div>

          <div className="pt-3 border-t border-[#F1ECE3] text-center">
            <Link to="/" className="text-xs text-[#0B1F3A]/65 hover:text-[#0B1F3A]">
              ← Return to TRS TEXTILES Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Gate: Non-admin or Unauthenticated
  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#0B1F3A] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-[#C9A227]/40 rounded-md p-8 space-y-5">
          <div className="text-center space-y-1.5">
            <ShieldCheck className="w-9 h-9 text-[#C9A227] mx-auto" />
            <p className="text-xs uppercase tracking-widest text-[#A68218] font-semibold">
              TRS TEXTILES Backoffice
            </p>
            <h1 className="font-serif text-2xl font-semibold text-[#0B1F3A]">
              {adminStatus?.needsSetup ? 'Claim Administrator Account' : 'Administrator Sign In'}
            </h1>
            </div>

          {adminResetInfo && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{adminResetInfo}</div>
          )}
          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{authError}</div>
          )}

          {adminAuthMode === 'login' ? (
          <form
            onSubmit={adminStatus?.needsSetup ? handleAdminSetup : handleAdminLogin}
            className="space-y-4"
          >
            {adminStatus?.needsSetup && (
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1">Administrator Name</label>
                <input
                  type="text"
                  required
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="admin@trstextiles.pk"
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1">
                Password {adminStatus?.needsSetup ? '(min 8 characters)' : ''}
              </label>
              <input
                type="password"
                required
                minLength={adminStatus?.needsSetup ? 8 : 1}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Enter secure password"
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#16325B] cursor-pointer"
            >
              {authLoading
                ? 'Verifying...'
                : adminStatus?.needsSetup
                  ? 'Create Admin & Enter Dashboard'
                  : 'Sign In to Dashboard'}
            </button>
            {!adminStatus?.needsSetup && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAdminResetInfo('');
                    setAdminAuthMode('forgot-request');
                  }}
                  className="text-xs font-medium text-[#B9A05B] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}
          </form>
        ) : adminAuthMode === 'forgot-request' ? (
          <form onSubmit={handleAdminForgotRequest} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1">Administrator Email</label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="admin@trstextiles.com"
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#16325B] cursor-pointer disabled:opacity-60"
            >
              {authLoading ? 'Sending reset code...' : 'Send Reset Code'}
            </button>
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setAdminResetInfo('');
                  setAdminAuthMode('login');
                }}
                className="text-xs text-[#0B1F3A]/70 underline cursor-pointer"
              >
                Back to Administrator Sign In
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleAdminResetPassword} className="space-y-3">
            <input
              type="text"
              required
              value={adminResetCode}
              onChange={(e) => setAdminResetCode(e.target.value)}
              placeholder="6-digit reset code"
              className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              value={adminNewPassword}
              onChange={(e) => setAdminNewPassword(e.target.value)}
              placeholder="New password (min 8 characters)"
              className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              value={adminConfirmPassword}
              onChange={(e) => setAdminConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#16325B] cursor-pointer disabled:opacity-60"
            >
              {authLoading ? 'Updating password...' : 'Reset Admin Password'}
            </button>
            <div className="flex items-center justify-between text-xs text-[#0B1F3A]/70">
              <button
                type="button"
                disabled={adminResetCooldown > 0 || authLoading}
                onClick={handleAdminForgotRequest}
                className="underline disabled:opacity-50 cursor-pointer"
              >
                {adminResetCooldown > 0 ? `Resend in ${adminResetCooldown}s` : 'Resend code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setAdminResetInfo('');
                  setAdminAuthMode('login');
                }}
                className="underline cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}

          <div className="pt-4 border-t border-[#F1ECE3] text-center">
            <Link to="/" className="text-xs text-[#0B1F3A]/65 hover:text-[#0B1F3A]">
              ← Return to TRS TEXTILES Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Product Form Helpers
  const openNewProductForm = () => {
    const firstCat = categories[0]?.id || 1;
    const firstSub = subcategories.find((s) => s.category_id === firstCat)?.id || subcategories[0]?.id || 1;
    setEditingProductId(null);
    setPForm({
      name: '',
      sku: `TRS-${Math.floor(1000 + Math.random() * 9000)}`,
      description: '',
      fabric_type: '',
      fabric_details: 'Cutting: 4.5 Meters Unstitched | Season: 2026 Collection',
      category_id: firstCat,
      subcategory_id: firstSub,
      brand_id: brands[0]?.id || 1,
      price: 5500,
      discount_price: '',
      colors: 'Ivory, Midnight Navy',
      sizes: 'Unstitched 3-Piece',
      images: '/assets/images/women_embroidered_lawn_1797405947683.jpg',
      stock_quantity: 30,
      status: 'active',
      is_featured: false,
      is_new_arrival: true,
    });
    setShowProductForm(true);
  };

  const openEditProductForm = (p: Product) => {
    setEditingProductId(p.id);
    setPForm({
      name: p.name,
      sku: p.sku,
      description: p.description,
      fabric_type: p.fabric_type,
      fabric_details: p.fabric_details,
      category_id: p.category_id,
      subcategory_id: p.subcategory_id,
      brand_id: p.brand_id || brands[0]?.id || 1,
      price: p.price,
      discount_price: p.discount_price !== null ? String(p.discount_price) : '',
      colors: p.colors.join(', '),
      sizes: p.sizes.join(', '),
      images: p.images.join(', '),
      stock_quantity: p.stock_quantity,
      status: p.status,
      is_featured: p.is_featured,
      is_new_arrival: p.is_new_arrival,
    });
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: pForm.name,
      sku: pForm.sku,
      description: pForm.description,
      fabric_type: pForm.fabric_type,
      fabric_details: pForm.fabric_details,
      category_id: Number(pForm.category_id),
      subcategory_id: Number(pForm.subcategory_id),
      brand_id: Number(pForm.brand_id) || null,
      price: Number(pForm.price),
      discount_price: pForm.discount_price ? Number(pForm.discount_price) : null,
      colors: pForm.colors.split(',').map((s) => s.trim()).filter(Boolean),
      sizes: pForm.sizes.split(',').map((s) => s.trim()).filter(Boolean),
      images: pForm.images.split(',').map((s) => s.trim()).filter(Boolean),
      stock_quantity: Number(pForm.stock_quantity),
      status: pForm.status,
      is_featured: pForm.is_featured,
      is_new_arrival: pForm.is_new_arrival,
    };
    try {
      if (editingProductId) {
        await apiRequest(`/api/admin/products/${editingProductId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Product updated on storefront.');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('New product published to storefront.');
      }
      setShowProductForm(false);
      await loadAllAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    }
  };

  const handleDeleteProduct = (p: Product) => {
    requestConfirm(
      'Delete Product',
      `Are you sure you want to permanently remove "${p.name}" (${p.sku}) from the catalog?`,
      async () => {
        await apiRequest(`/api/admin/products/${p.id}`, { method: 'DELETE' });
        await loadAllAdminData();
        showToast('Product removed.', 'info');
      }
    );
  };

  const handleUpdateOrder = async (
    orderId: number,
    updates: { order_status?: string; payment_status?: string; tracking_number?: string }
  ) => {
    await apiRequest(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    await loadAllAdminData();
    showToast('Order updated.');
  };

  const handleQuickStock = async (productId: number, stock_quantity: number, status: string) => {
    await apiRequest(`/api/admin/inventory/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ stock_quantity, status }),
    });
    await loadAllAdminData();
    showToast('Inventory updated.');
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'products', label: 'Products', icon: <Package className="w-4 h-4" /> },
    { id: 'categories', label: 'Main Categories', icon: <FolderTree className="w-4 h-4" /> },
    { id: 'subcategories', label: 'Subcategories', icon: <Layers className="w-4 h-4" /> },
    { id: 'brands', label: 'Brands', icon: <Award className="w-4 h-4" /> },
    { id: 'inventory', label: 'Inventory & Stock', icon: <Boxes className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'payments', label: 'Payments', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'coupons', label: 'Coupons & Promos', icon: <Tag className="w-4 h-4" /> },
    { id: 'banners', label: 'Banners & Sliders', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'reviews', label: 'Reviews', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'inquiries', label: 'Inquiries', icon: <Mail className="w-4 h-4" /> },
    { id: 'newsletter', label: 'Newsletter', icon: <Newspaper className="w-4 h-4" /> },
    { id: 'settings', label: 'Website Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const matchingFormSubs = subcategories.filter((s) => s.category_id === Number(pForm.category_id));

  return (
    <div className="min-h-screen bg-[#F8F6F2] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#0B1F3A] text-white shrink-0 flex flex-col border-r border-[#C9A227]/20">
        <div className="px-5 py-5 border-b border-white/10">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#C9A227] font-semibold">
            TRS TEXTILES
          </p>
          <h1 className="font-serif text-xl font-semibold">Admin Studio</h1>
        </div>

        <nav className="flex-1 overflow-x-auto lg:overflow-y-auto flex lg:flex-col gap-1 p-3">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === item.id
                  ? 'bg-[#C9A227] text-[#0B1F3A] font-semibold'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 text-xs print:hidden">
          <button
            type="button"
            disabled={downloadingZip}
            onClick={() => void handleDownloadZip()}
            className="flex items-center justify-center gap-2 w-full py-2 bg-[#C9A227] text-[#0B1F3A] font-semibold hover:bg-[#D8B43C] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {downloadingZip ? 'Preparing TRS.zip...' : 'Download TRS.zip'}
          </button>
          <Link
            to="/"
            className="flex items-center justify-center gap-2 w-full py-2 border border-white/25 text-white/90 hover:bg-white/10"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View Live Storefront
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="flex items-center justify-center gap-2 w-full py-2 text-white/65 hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out ({user.email})
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D6] pb-4">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A]">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h2>
            <p className="text-xs text-[#0B1F3A]/60 mt-0.5">
              Live database management — changes reflect on TRS TEXTILES storefront immediately.
            </p>
          </div>
          {loadingData && <span className="text-xs text-[#A68218]">Syncing database...</span>}
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && stats && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E5E0D6] p-5">
                <p className="text-xs text-[#0B1F3A]/60">Total Sales</p>
                <p className="font-serif text-2xl font-semibold text-[#0B1F3A] tabular-nums mt-1">
                  {formatPKR(stats.totalSales)}
                </p>
                <p className="text-[11px] text-[#0B1F3A]/50 mt-1 tabular-nums">
                  Paid: {formatPKR(stats.paidRevenue)}
                </p>
              </div>
              <div className="bg-white border border-[#E5E0D6] p-5">
                <p className="text-xs text-[#0B1F3A]/60">Total Orders</p>
                <p className="font-serif text-2xl font-semibold text-[#0B1F3A] tabular-nums mt-1">
                  {stats.totalOrders}
                </p>
                <p className="text-[11px] text-[#A68218] mt-1 tabular-nums">
                  {stats.pendingOrders} awaiting fulfillment
                </p>
              </div>
              <div className="bg-white border border-[#E5E0D6] p-5">
                <p className="text-xs text-[#0B1F3A]/60">Registered Customers</p>
                <p className="font-serif text-2xl font-semibold text-[#0B1F3A] tabular-nums mt-1">
                  {stats.totalCustomers}
                </p>
                <p className="text-[11px] text-[#0B1F3A]/50 mt-1 tabular-nums">
                  {stats.openInquiries} open inquiries
                </p>
              </div>
              <div className="bg-white border border-[#E5E0D6] p-5">
                <p className="text-xs text-[#0B1F3A]/60">Catalog Products</p>
                <p className="font-serif text-2xl font-semibold text-[#0B1F3A] tabular-nums mt-1">
                  {stats.totalProducts}
                </p>
                <p className="text-[11px] text-[#0B1F3A]/50 mt-1 tabular-nums">
                  {stats.totalCategories} main · {stats.totalSubcategories} subcategories
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E5E0D6] p-6 space-y-4">
                <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">Department Inventory</h3>
                <div className="divide-y divide-[#F1ECE3]">
                  {categoryBreakdown.map((cb) => (
                    <div key={cb.name} className="py-3 flex justify-between text-sm">
                      <span className="font-medium text-[#0B1F3A]">{cb.name}</span>
                      <span className="text-xs text-[#0B1F3A]/70 tabular-nums">
                        {cb.product_count} products · {cb.total_stock} units in stock
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E5E0D6] p-6 space-y-4">
                <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">Low Stock Watchlist (≤ 20)</h3>
                <div className="divide-y divide-[#F1ECE3]">
                  {lowStock.length === 0 ? (
                    <p className="text-sm text-[#0B1F3A]/60">All products are comfortably stocked.</p>
                  ) : (
                    lowStock.map((item) => (
                      <div key={item.id} className="py-2.5 flex justify-between text-sm">
                        <div>
                          <p className="font-medium text-[#0B1F3A]">{item.name}</p>
                          <p className="text-xs text-[#0B1F3A]/55 font-mono">{item.sku}</p>
                        </div>
                        <span className="text-xs font-semibold text-amber-800 tabular-nums">
                          {item.stock_quantity} left
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E5E0D6] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">Recent Orders</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-medium text-[#A68218] hover:underline cursor-pointer"
                >
                  Manage All Orders →
                </button>
              </div>
              {orders.length === 0 ? (
                <p className="text-sm text-[#0B1F3A]/60">No orders placed yet. New storefront orders will appear here immediately.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#F8F6F2] border-b border-[#E5E0D6] text-xs uppercase text-[#0B1F3A]/60">
                      <tr>
                        <th className="px-3 py-2">Order #</th>
                        <th className="px-3 py-2">Customer</th>
                        <th className="px-3 py-2">City</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1ECE3]">
                      {orders.slice(0, 6).map((ord) => (
                        <tr key={ord.id}>
                          <td className="px-3 py-2.5 font-mono text-xs font-semibold">{ord.order_number}</td>
                          <td className="px-3 py-2.5">{ord.customer_name}</td>
                          <td className="px-3 py-2.5 text-xs text-[#0B1F3A]/70">{ord.city}</td>
                          <td className="px-3 py-2.5 text-xs capitalize text-[#A68218] font-medium">{ord.order_status}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{formatPKR(ord.total_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <p className="text-sm text-[#0B1F3A]/70 tabular-nums">
                Showing {filteredProducts.length} of {products.length} products
              </p>
              <button
                type="button"
                onClick={openNewProductForm}
                className="px-5 py-2.5 bg-[#0B1F3A] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C9A227]" />
                Add New Product
              </button>
            </div>

            <div className="bg-white border border-[#E5E0D6] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 text-[#0B1F3A]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setProductPage(1);
                  }}
                  placeholder="Search by product name, SKU, or fabric..."
                  className="w-full pl-9 pr-3 py-2 border border-[#E5E0D6] text-xs"
                />
              </div>
              <select
                value={productCategoryFilter}
                onChange={(e) => {
                  setProductCategoryFilter(e.target.value);
                  setProductPage(1);
                }}
                className="sm:col-span-3 px-3 py-2 border border-[#E5E0D6] text-xs bg-white"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={productStatusFilter}
                onChange={(e) => {
                  setProductStatusFilter(e.target.value);
                  setProductPage(1);
                }}
                className="sm:col-span-3 px-3 py-2 border border-[#E5E0D6] text-xs bg-white"
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>

            {showProductForm && (
              <form onSubmit={handleSaveProduct} className="bg-white border border-[#0B1F3A] p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#F1ECE3] pb-3">
                  <h3 className="font-serif text-xl font-semibold text-[#0B1F3A]">
                    {editingProductId ? 'Edit Product' : 'Create Product'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowProductForm(false)}
                    className="text-xs text-[#0B1F3A]/65 hover:text-[#0B1F3A] cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium mb-1">Product Name *</label>
                    <input
                      type="text"
                      required
                      value={pForm.name}
                      onChange={(e) => setPForm({ ...pForm, name: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">SKU *</label>
                    <input
                      type="text"
                      required
                      value={pForm.sku}
                      onChange={(e) => setPForm({ ...pForm, sku: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Main Category *</label>
                    <select
                      value={pForm.category_id}
                      onChange={(e) => {
                        const nextCat = Number(e.target.value);
                        const firstMatch = subcategories.find((s) => s.category_id === nextCat);
                        setPForm({
                          ...pForm,
                          category_id: nextCat,
                          subcategory_id: firstMatch ? firstMatch.id : pForm.subcategory_id,
                        });
                      }}
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm bg-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Fabric Subcategory *</label>
                    <select
                      value={pForm.subcategory_id}
                      onChange={(e) => setPForm({ ...pForm, subcategory_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm bg-white"
                    >
                      {matchingFormSubs.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Brand</label>
                    <select
                      value={pForm.brand_id}
                      onChange={(e) => setPForm({ ...pForm, brand_id: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm bg-white"
                    >
                      {brands.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Fabric Type</label>
                    <input
                      type="text"
                      value={pForm.fabric_type}
                      onChange={(e) => setPForm({ ...pForm, fabric_type: e.target.value })}
                      placeholder="e.g. Boski, Khaddar, Embroidered Lawn"
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Regular Price (PKR) *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={pForm.price}
                      onChange={(e) => setPForm({ ...pForm, price: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Discount Price (PKR, Optional)</label>
                    <input
                      type="number"
                      min={0}
                      value={pForm.discount_price}
                      onChange={(e) => setPForm({ ...pForm, discount_price: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Stock Quantity</label>
                    <input
                      type="number"
                      min={0}
                      value={pForm.stock_quantity}
                      onChange={(e) => setPForm({ ...pForm, stock_quantity: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Status</label>
                    <select
                      value={pForm.status}
                      onChange={(e) => setPForm({ ...pForm, status: e.target.value as 'active' | 'draft' | 'out_of_stock' })}
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm bg-white"
                    >
                      <option value="active">Active</option>
                      <option value="draft">Draft</option>
                      <option value="out_of_stock">Out of Stock</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Colors (comma-separated)</label>
                    <input
                      type="text"
                      value={pForm.colors}
                      onChange={(e) => setPForm({ ...pForm, colors: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Sizes / Cuttings (comma-separated)</label>
                    <input
                      type="text"
                      value={pForm.sizes}
                      onChange={(e) => setPForm({ ...pForm, sizes: e.target.value })}
                      className="w-full px-3 py-2 border border-[#E5E0D6] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Product Description</label>
                  <textarea
                    rows={2}
                    value={pForm.description}
                    onChange={(e) => setPForm({ ...pForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E5E0D6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Fabric Specifications (separate lines with |)</label>
                  <input
                    type="text"
                    value={pForm.fabric_details}
                    onChange={(e) => setPForm({ ...pForm, fabric_details: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E5E0D6] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Gallery Image URLs (comma-separated) or Upload</label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={pForm.images}
                      onChange={(e) => setPForm({ ...pForm, images: e.target.value })}
                      className="flex-1 px-3 py-2 border border-[#E5E0D6] text-sm"
                    />
                    <label className="px-4 py-2 border border-[#E5E0D6] bg-[#F8F6F2] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Photo
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            const url = await uploadImage(f);
                            if (url) {
                              setPForm((prev) => ({
                                ...prev,
                                images: prev.images ? `${url}, ${prev.images}` : url,
                              }));
                            }
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1 text-sm">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pForm.is_featured}
                      onChange={(e) => setPForm({ ...pForm, is_featured: e.target.checked })}
                      className="accent-[#0B1F3A]"
                    />
                    Featured Collection
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pForm.is_new_arrival}
                      onChange={(e) => setPForm({ ...pForm, is_new_arrival: e.target.checked })}
                      className="accent-[#0B1F3A]"
                    />
                    New Arrival
                  </label>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer"
                  >
                    {editingProductId ? 'Update Product' : 'Publish Product'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowProductForm(false)}
                    className="px-5 py-2.5 border border-[#E5E0D6] text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F8F6F2] border-b border-[#E5E0D6] text-xs uppercase text-[#0B1F3A]/65">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE3]">
                  {pagedProducts.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 flex items-center gap-3">
                        <div className="w-11 h-11 bg-[#F1ECE3] overflow-hidden shrink-0">
                          <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <p className="font-medium text-[#0B1F3A] line-clamp-1">{p.name}</p>
                          <p className="text-xs font-mono text-[#0B1F3A]/55">{p.sku}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#0B1F3A]/75">
                        {p.category_name} · {p.subcategory_name}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <span className="font-semibold">{formatPKR(p.discount_price ?? p.price)}</span>
                        {p.discount_price && (
                          <span className="block text-[11px] text-[#0B1F3A]/45 line-through">
                            {formatPKR(p.price)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums">{p.stock_quantity}</td>
                      <td className="px-4 py-3 text-xs capitalize">{p.status.replace(/_/g, ' ')}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditProductForm(p)}
                          className="p-1.5 text-[#0B1F3A]/60 hover:text-[#0B1F3A] cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          className="p-1.5 text-[#0B1F3A]/50 hover:text-red-700 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {pagedProducts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#0B1F3A]/60">
                        No products match your search filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {productTotalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-[#0B1F3A]/70">
                <span>
                  Page {productPage} of {productTotalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={productPage <= 1}
                    onClick={() => setProductPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 bg-white border border-[#E5E0D6] disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={productPage >= productTotalPages}
                    onClick={() => setProductPage((p) => Math.min(productTotalPages, p + 1))}
                    className="px-3 py-1.5 bg-white border border-[#E5E0D6] disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* INVENTORY */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E5E0D6] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-8 relative">
                <Search className="w-4 h-4 text-[#0B1F3A]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={inventorySearch}
                  onChange={(e) => {
                    setInventorySearch(e.target.value);
                    setInventoryPage(1);
                  }}
                  placeholder="Search SKU, product name, or fabric..."
                  className="w-full pl-9 pr-3 py-2 border border-[#E5E0D6] text-xs"
                />
              </div>
              <select
                value={inventoryFilter}
                onChange={(e) => {
                  setInventoryFilter(e.target.value as 'all' | 'low' | 'out');
                  setInventoryPage(1);
                }}
                className="sm:col-span-4 px-3 py-2 border border-[#E5E0D6] text-xs bg-white"
              >
                <option value="all">All Stock Levels ({products.length})</option>
                <option value="low">Low Stock (1–20 units)</option>
                <option value="out">Out of Stock (0 units)</option>
              </select>
            </div>

            <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F8F6F2] border-b border-[#E5E0D6] text-xs uppercase text-[#0B1F3A]/65">
                  <tr>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Fabric</th>
                    <th className="px-4 py-3">Stock Quantity</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE3]">
                  {pagedInventory.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                      <td className="px-4 py-3 font-medium text-[#0B1F3A]">{p.name}</td>
                      <td className="px-4 py-3 text-xs text-[#0B1F3A]/70">{p.fabric_type}</td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          defaultValue={p.stock_quantity}
                          onBlur={(e) => void handleQuickStock(p.id, Number(e.target.value), p.status)}
                          className="w-24 px-2.5 py-1 border border-[#E5E0D6] text-sm tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={p.status}
                          onChange={(e) => void handleQuickStock(p.id, p.stock_quantity, e.target.value)}
                          className="px-2.5 py-1 border border-[#E5E0D6] text-xs bg-white"
                        >
                          <option value="active">Active</option>
                          <option value="out_of_stock">Out of Stock</option>
                          <option value="draft">Draft</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {pagedInventory.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#0B1F3A]/60">
                        No inventory items match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {inventoryTotalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-[#0B1F3A]/70">
                <span>
                  Page {inventoryPage} of {inventoryTotalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={inventoryPage <= 1}
                    onClick={() => setInventoryPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 bg-white border border-[#E5E0D6] disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={inventoryPage >= inventoryTotalPages}
                    onClick={() => setInventoryPage((p) => Math.min(inventoryTotalPages, p + 1))}
                    className="px-3 py-1.5 bg-white border border-[#E5E0D6] disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E5E0D6] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-8 relative">
                <Search className="w-4 h-4 text-[#0B1F3A]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => {
                    setOrderSearch(e.target.value);
                    setOrderPage(1);
                  }}
                  placeholder="Search order #, customer, phone, email, or city..."
                  className="w-full pl-9 pr-3 py-2 border border-[#E5E0D6] text-xs"
                />
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => {
                  setOrderStatusFilter(e.target.value);
                  setOrderPage(1);
                }}
                className="sm:col-span-4 px-3 py-2 border border-[#E5E0D6] text-xs bg-white"
              >
                <option value="">All Order Statuses ({orders.length})</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {pagedOrders.length === 0 ? (
              <div className="bg-white border border-[#E5E0D6] p-10 text-center text-sm text-[#0B1F3A]/60">
                {orders.length === 0
                  ? 'No customer orders recorded yet. Orders placed via Checkout will appear here in real time.'
                  : 'No orders match your current filter.'}
              </div>
            ) : (
              pagedOrders.map((ord) => (
                <div key={ord.id} className="bg-white border border-[#E5E0D6] p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F1ECE3] pb-3">
                    <div>
                      <p className="font-mono font-semibold text-[#0B1F3A]">{ord.order_number}</p>
                      <p className="text-xs text-[#0B1F3A]/65 mt-0.5">
                        {ord.customer_name} · {ord.customer_phone} · {ord.city}
                      </p>
                      <p className="text-xs text-[#0B1F3A]/55">{ord.shipping_address}</p>
                      {(ord.payment_reference || ord.payment_receipt_url) && (
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                          {ord.payment_reference && (
                            <span className="px-2 py-0.5 bg-[#F8F6F2] border border-[#E5E0D6] font-mono">
                              Ref: {ord.payment_reference}
                            </span>
                          )}
                          {ord.payment_receipt_url && (
                            <button
                              type="button"
                              onClick={() => setReceiptPreviewUrl(ord.payment_receipt_url || null)}
                              className="text-[#A68218] font-medium hover:underline cursor-pointer"
                            >
                              View Payment Receipt →
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <input
                        type="text"
                        defaultValue={ord.tracking_number}
                        onBlur={(e) => {
                          if (e.target.value.trim() !== ord.tracking_number) {
                            void handleUpdateOrder(ord.id, { tracking_number: e.target.value.trim() });
                          }
                        }}
                        placeholder="Tracking #"
                        aria-label={`Tracking number for ${ord.order_number}`}
                        className="w-36 px-2.5 py-1.5 border border-[#E5E0D6] text-xs font-mono"
                      />
                      <select
                        value={ord.order_status}
                        onChange={(e) => void handleUpdateOrder(ord.id, { order_status: e.target.value })}
                        className="px-3 py-1.5 border border-[#E5E0D6] text-xs font-medium bg-white"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <select
                        value={ord.payment_status}
                        onChange={(e) => void handleUpdateOrder(ord.id, { payment_status: e.target.value })}
                        className="px-3 py-1.5 border border-[#E5E0D6] text-xs font-medium bg-white"
                      >
                        <option value="pending">Payment Pending</option>
                        <option value="paid">Paid</option>
                        <option value="failed">Failed</option>
                        <option value="refunded">Refunded</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(ord)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B1F3A] text-xs font-medium text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white transition-colors cursor-pointer"
                        title="Print Invoice / Packing Slip"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Invoice
                      </button>
                      <span className="font-semibold text-sm tabular-nums">{formatPKR(ord.total_amount)}</span>
                    </div>
                  </div>
                  <div className="text-xs text-[#0B1F3A]/75 space-y-1">
                    {(ord.items || []).map((i, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {i.quantity}x {i.product_name} ({[i.selected_color, i.selected_size].filter(Boolean).join(', ')})
                        </span>
                        <span className="tabular-nums">{formatPKR(i.line_total)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}

            {orderTotalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-[#0B1F3A]/70">
                <span>
                  Page {orderPage} of {orderTotalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={orderPage <= 1}
                    onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 bg-white border border-[#E5E0D6] disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={orderPage >= orderTotalPages}
                    onClick={() => setOrderPage((p) => Math.min(orderTotalPages, p + 1))}
                    className="px-3 py-1.5 bg-white border border-[#E5E0D6] disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* PAYMENTS */}
        {activeTab === 'payments' && (
          <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F8F6F2] border-b border-[#E5E0D6] text-xs uppercase text-[#0B1F3A]/65">
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Method &amp; Proof</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1ECE3]">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#0B1F3A]/60">
                      No payment transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold">{ord.order_number}</td>
                      <td className="px-4 py-3">{ord.customer_name}</td>
                      <td className="px-4 py-3 text-xs space-y-1">
                        <span className="capitalize block font-medium text-[#0B1F3A]">
                          {ord.payment_method.replace(/_/g, ' ')}
                        </span>
                        {ord.payment_reference && (
                          <span className="font-mono text-[11px] text-[#0B1F3A]/65 block">
                            Ref: {ord.payment_reference}
                          </span>
                        )}
                        {ord.payment_receipt_url && (
                          <button
                            type="button"
                            onClick={() => setReceiptPreviewUrl(ord.payment_receipt_url || null)}
                            className="text-[11px] text-[#A68218] font-medium hover:underline cursor-pointer"
                          >
                            View Receipt Screenshot
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums font-semibold">{formatPKR(ord.total_amount)}</td>
                      <td className="px-4 py-3">
                        <select
                          value={ord.payment_status}
                          onChange={(e) => void handleUpdateOrder(ord.id, { payment_status: e.target.value })}
                          className="px-2.5 py-1 border border-[#E5E0D6] text-xs bg-white"
                        >
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="failed">Failed</option>
                          <option value="refunded">Refunded</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* DELEGATED MODULES */}
        {activeTab === 'categories' && (
          <AdminCategoriesSection
            categories={categories}
            onReload={loadAllAdminData}
            showToast={showToast}
            uploadImage={uploadImage}
            requestConfirm={requestConfirm}
          />
        )}
        {activeTab === 'subcategories' && (
          <AdminSubcategoriesSection
            categories={categories}
            subcategories={subcategories}
            onReload={loadAllAdminData}
            showToast={showToast}
            uploadImage={uploadImage}
            requestConfirm={requestConfirm}
          />
        )}
        {activeTab === 'brands' && (
          <AdminBrandsSection
            brands={brands}
            onReload={loadAllAdminData}
            showToast={showToast}
            uploadImage={uploadImage}
            requestConfirm={requestConfirm}
          />
        )}
        {activeTab === 'customers' && (
          <AdminCustomersSection
            customers={customers}
            onReload={loadAllAdminData}
            showToast={showToast}
            uploadImage={uploadImage}
            requestConfirm={requestConfirm}
          />
        )}
        {activeTab === 'coupons' && (
          <AdminCouponsSection
            coupons={coupons}
            onReload={loadAllAdminData}
            showToast={showToast}
            uploadImage={uploadImage}
            requestConfirm={requestConfirm}
          />
        )}
        {activeTab === 'banners' && (
          <AdminBannersSection
            banners={banners}
            onReload={loadAllAdminData}
            showToast={showToast}
            uploadImage={uploadImage}
            requestConfirm={requestConfirm}
          />
        )}
        {activeTab === 'reviews' && (
          <AdminReviewsSection
            reviews={reviews}
            onReload={loadAllAdminData}
            showToast={showToast}
            uploadImage={uploadImage}
            requestConfirm={requestConfirm}
          />
        )}
        {activeTab === 'inquiries' && (
          <AdminInquiriesSection
            inquiries={inquiries}
            onReload={loadAllAdminData}
            showToast={showToast}
            uploadImage={uploadImage}
            requestConfirm={requestConfirm}
          />
        )}
        {activeTab === 'newsletter' && (
          <AdminNewsletterSection
            subscribers={subscribers}
            onReload={loadAllAdminData}
            showToast={showToast}
            uploadImage={uploadImage}
            requestConfirm={requestConfirm}
          />
        )}
        {activeTab === 'settings' && (
          <AdminSettingsSection
            initialSettings={settings}
            onReload={loadAllAdminData}
            showToast={showToast}
            uploadImage={uploadImage}
            requestConfirm={requestConfirm}
          />
        )}
      </main>

      {/* Confirmation Dialog Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 bg-[#0B1F3A]/60 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E0D6] w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">
                  {confirmModal.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#0B1F3A]/75 mt-1">{confirmModal.message}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 border border-[#E5E0D6] text-xs font-medium text-[#0B1F3A] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmModal.onConfirm();
                    setConfirmModal(null);
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
                className="px-4 py-2 bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {confirmBusy ? 'Processing...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Receipt Preview Modal */}
      {receiptPreviewUrl && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1F3A]/75 flex items-center justify-center p-4"
          onClick={() => setReceiptPreviewUrl(null)}
        >
          <div
            className="bg-white border border-[#E5E0D6] max-w-2xl w-full p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F1ECE3] pb-2">
              <p className="font-serif text-base font-semibold text-[#0B1F3A]">
                Customer Payment Receipt
              </p>
              <button
                type="button"
                onClick={() => setReceiptPreviewUrl(null)}
                className="p-1 text-[#0B1F3A]/70 hover:text-[#0B1F3A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto bg-[#F8F6F2] flex items-center justify-center p-2">
              <SafeImage
                src={receiptPreviewUrl}
                alt="Payment receipt"
                className="max-w-full max-h-[70vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <InvoiceModal
          order={invoiceOrder}
          storeSettings={settings}
          onClose={() => setInvoiceOrder(null)}
        />
      )}
    </div>
  );
}
