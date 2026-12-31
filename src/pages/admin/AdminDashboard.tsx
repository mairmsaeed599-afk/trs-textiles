import React, { useCallback, useEffect, useState } from 'react';
import AdminReviewsManagement from '../../components/admin/AdminReviewsManagement';
import AdminInquiriesManagement from '../../components/admin/AdminInquiriesManagement';
import AdminSettingsManagement from '../../components/admin/AdminSettingsManagement';
import AdminPromotionsManagement from '../../components/admin/AdminPromotionsManagement';
import AdminBannersManagement from '../../components/admin/AdminBannersManagement';
import { Link, useNavigate
} from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  FolderTree,
  Package,
  Users,
  MessageSquare,
  Settings,
  LogOut,
  ExternalLink,
  RefreshCw,
 Bell, Tag, PanelLeftClose, PanelLeftOpen, Mail,
  Menu
} from 'lucide-react';
import { apiRequest, formatPKR, getAuthToken } from '../../api';
import { useStore } from '../../context/StoreContext';
import OrdersManagement from '../../components/admin/OrdersManagement';

import CategoriesManagement from '../../components/admin/CategoriesManagement';
import ProductsManagement from '../../components/admin/ProductsManagement';
import CustomersManagement from '../../components/admin/CustomersManagement';
type AdminTab = 'overview' | 'orders' | 'categories' | 'products' | 'customers' | 'reviews' | 'settings' | 'promotions' | 'banners' | 'inquiries';

interface AdminStats {
  totalRevenue?: number;
  revenue?: number;
  totalOrders?: number;
  ordersCount?: number;
  totalProducts?: number;
  productsCount?: number;
  totalCustomers?: number;
  customersCount?: number;
}

interface AdminOrder {
  _id?: string;
  id?: string | number;
  orderNumber?: string;
  customerName?: string;
  customerEmail?: string;
  totalAmount?: number;
  total_amount?: number;
  status?: string;
  order_status?: string;
}

interface AdminCategory {
  _id?: string;
  id?: string | number;
  name?: string;
  slug?: string;
}

interface AdminProduct {
  _id?: string;
  id?: string | number;
  name?: string;
  title?: string;
  price?: number;
  stock?: number;
}

interface AdminCustomer {
  _id?: string;
  id?: string | number;
  name?: string;
  email?: string;
  role?: string;
}

interface AdminReview {
  _id?: string;
  id?: string | number;
  reviewerName?: string;
  rating?: number;
  comment?: string;
}

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className='w-4 h-4' /> },
  { id: 'orders', label: 'Orders', icon: <ShoppingBag className='w-4 h-4' /> },
  { id: 'categories', label: 'Categories', icon: <FolderTree className='w-4 h-4' /> },
  { id: 'products', label: 'Products', icon: <Package className='w-4 h-4' /> },
  { id: 'customers', label: 'Customers', icon: <Users className='w-4 h-4' /> },
  { id: 'reviews', label: 'Reviews', icon: <MessageSquare className='w-4 h-4' /> },
  { id: 'inquiries', label: 'Inquiries', icon: <Mail className='w-4 h-4' /> },
  { id: 'promotions', label: 'Promotions', icon: <Tag className="h-4 w-4" /> },
  { id: 'banners', label: 'Banners', icon: <LayoutDashboard className='w-4 h-4' /> },
  { id: 'settings', label: 'Settings', icon: <Settings className='w-4 h-4' /> },
];

export function AdminDashboard() {
  const navigate = useNavigate();
  const store = useStore() as { logout?: () => void };

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [notifOpen, setNotifOpen] = useState(false);
  const [adminNotifications, setAdminNotifications] = useState<Array<{ id: string; title: string; message: string; read: boolean; targetTab?: string }>>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const token =
        localStorage.getItem('trs_admin_token') ||
        localStorage.getItem('admin_token') ||
        localStorage.getItem('token') ||
        '';
      const headers: Record<string, string> = token ? { Authorization: 'Bearer ' + token } : {};
      const res = await fetch('/api/admin/notifications?limit=15', { credentials: 'include', headers });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.notifications)) setAdminNotifications(data.notifications);
      if (typeof data.unreadCount === 'number') setUnreadCount(data.unreadCount);
    } catch {}
  };

  useEffect(() => {
    loadNotifications();
  }, []);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [desktopNavOpen, setDesktopNavOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = getAuthToken?.();
      const headers: Record<string, string> = token ? { Authorization: 'Bearer ' + token } : {};
      const [statsRes, ordersRes, catsRes, prodsRes, custRes, revRes] = await Promise.allSettled([
        apiRequest<AdminStats>('/api/admin/stats', { headers }),
        apiRequest<{ orders?: AdminOrder[] } | AdminOrder[]>('/api/admin/orders', { headers }),
        apiRequest<{ categories?: AdminCategory[] } | AdminCategory[]>('/api/categories', { headers }),
        apiRequest<{ products?: AdminProduct[] } | AdminProduct[]>('/api/products', { headers }),
        apiRequest<{ customers?: AdminCustomer[] } | AdminCustomer[]>('/api/admin/customers', { headers }),
        apiRequest<{ reviews?: AdminReview[] } | AdminReview[]>('/api/admin/reviews', { headers }),
      ]);
      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value ?? {});
      } else {
        setErrorMsg(statsRes.reason instanceof Error ? statsRes.reason.message : 'Failed to load /api/admin/stats');
      }
      if (ordersRes.status === 'fulfilled') {
        const v = ordersRes.value;
        setOrders(Array.isArray(v) ? v : v?.orders ?? []);
      }
      if (catsRes.status === 'fulfilled') {
        const v = catsRes.value;
        setCategories(Array.isArray(v) ? v : v?.categories ?? []);
      }
      if (prodsRes.status === 'fulfilled') {
        const v = prodsRes.value;
        setProducts(Array.isArray(v) ? v : v?.products ?? []);
      }
      if (custRes.status === 'fulfilled') {
        const v = custRes.value;
        setCustomers(Array.isArray(v) ? v : v?.customers ?? []);
      }
      if (revRes.status === 'fulfilled') {
        const v = revRes.value;
        setReviews(Array.isArray(v) ? v : v?.reviews ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllAdminData();
  }, [loadAllAdminData]);

  const handleSignOut = () => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('trs_token');
      store?.logout?.();
    } finally {
      navigate('/login');
    }
  };

  const revenueVal = stats?.totalRevenue ?? stats?.revenue ?? 0;
  const ordersVal = stats?.totalOrders ?? stats?.ordersCount ?? orders.length;
  const productsVal = stats?.totalProducts ?? stats?.productsCount ?? products.length;
  const customersVal = stats?.totalCustomers ?? stats?.customersCount ?? customers.length;

  return (
    <div className='min-h-screen bg-[#F8F7F3] text-[#0B1F3A] flex overflow-x-clip'>
      {mobileNavOpen && <div data-testid="admin-mobile-backdrop" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-30 bg-slate-950/50 md:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 flex flex-col justify-between border-r border-[#E5E0D6] bg-white text-[#0B1F3A] overflow-hidden transition-transform duration-300 ease-in-out md:sticky md:top-0 md:h-screen md:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'} ${desktopNavOpen ? 'md:w-64' : 'md:w-[72px]'}`}>
        <div className='flex flex-col flex-1 min-h-0'>
          <div className='px-4 py-5 border-b border-[#E5E0D6] flex items-center justify-between gap-2 shrink-0'>
            <div className={`min-w-0 ${desktopNavOpen ? '' : 'md:hidden'}`}>
              <p className='text-[11px] uppercase tracking-[0.2em] text-[#C9A227] font-semibold truncate'>TRS TEXTILE</p>
              <h1 className='font-sans text-xl text-[#0B1F3A] mt-0.5 truncate'>Admin Studio</h1>
            </div>
            <button
              type='button'
              data-testid='admin-desktop-toggle'
              onClick={() => setDesktopNavOpen((prev) => !prev)}
              title={desktopNavOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              aria-label={desktopNavOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              className='hidden md:inline-flex items-center justify-center rounded-lg p-2 text-[#0B1F3A] hover:bg-[#F8F7F3] cursor-pointer shrink-0'
            >
              {desktopNavOpen ? <PanelLeftClose className='w-4 h-4' /> : <PanelLeftOpen className='w-4 h-4' />}
            </button>
          </div>
          <div className='flex items-center justify-between border-b border-[#E5E0D6] px-4 py-3 md:hidden shrink-0'>
            <span className='text-xs font-semibold uppercase text-[#0B1F3A]'>Menu</span>
            <button type='button' data-testid='admin-mobile-close' onClick={() => setMobileNavOpen(false)} className='rounded-lg p-1.5 text-[#0B1F3A] hover:bg-[#F8F7F3]'>?</button>
          </div>
          <nav className='p-3 space-y-1 overflow-y-auto flex-1 min-h-0'>
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type='button'
                  title={!desktopNavOpen ? item.label : undefined}
                  onClick={() => { setActiveTab(item.id); setMobileNavOpen(false); }}
                  className={'w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ' + (active ? 'bg-[#0B1F3A] text-white border-l-4 border-[#C9A227]' : 'text-[#0B1F3A] hover:bg-[#F8F7F3] hover:text-[#0B1F3A]')}
                >
                  <span className='shrink-0'>{item.icon}</span>
                  {desktopNavOpen && <span className='truncate'>{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>
        <div className='p-3 border-t border-[#E5E0D6] space-y-1.5 shrink-0 bg-white'>
          <Link to='/' className='w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-[#0B1F3A] hover:bg-[#F8F7F3]'>
            {desktopNavOpen && <span>View Storefront</span>}
            <ExternalLink className='w-3.5 h-3.5 shrink-0' />
          </Link>
          <button type='button' onClick={handleSignOut} className='w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer'>
            <LogOut className='w-4 h-4 shrink-0' />
            {desktopNavOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      <main className='flex-1 min-w-0 w-full max-w-full overflow-x-hidden p-4 sm:p-6 md:p-8 xl:max-w-6xl'>
        <div className='flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E0D6] mb-6 min-w-0 w-full'>
          <div className='flex items-start gap-3 min-w-0 flex-1'>
            <button
              type='button'
              data-testid='admin-mobile-open'
              onClick={() => setMobileNavOpen(true)}
              aria-label='Open menu'
              className='md:hidden inline-flex items-center justify-center rounded-lg border border-[#E5E0D6] bg-white p-2 text-[#0B1F3A] shrink-0 mt-0.5'
            >
              <Menu className='w-4 h-4' />
            </button>
          <div className='min-w-0 flex-1'>
            <div className="flex items-center justify-between gap-2 sm:gap-4">
              <h2 className='font-sans text-2xl sm:text-3xl text-[#0B1F3A] truncate'>{NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Dashboard'}</h2>
              <div className="relative">
                <button
                  type="button"
                  data-testid="admin-notif-bell"
                  onClick={() => { setNotifOpen((v) => !v); if (!notifOpen) loadNotifications(); }}
                  className="relative shrink-0 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-[#0B1F3A] hover:bg-slate-50"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#B9A05B] px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-bold text-[#0B1F3A]">Notifications</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const token = localStorage.getItem('trs_admin_token') || localStorage.getItem('admin_token') || localStorage.getItem('token') || '';
                          const headers: Record<string, string> = token ? { Authorization: 'Bearer ' + token } : {};
                          await fetch('/api/admin/notifications/read-all', { method: 'POST', credentials: 'include', headers });
                          setUnreadCount(0);
                          setAdminNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                        }}
                        className="text-[11px] font-semibold text-[#B9A05B] hover:underline"
                      >
                        Mark all as read
                      </button>
                    </div>
                    <div className="max-h-64 space-y-1.5 overflow-y-auto">
                      {adminNotifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-400">No recent notifications.</p>
                      ) : (
                        adminNotifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.targetTab === 'orders') setActiveTab('orders');
                            }}
                            className={`w-full rounded-lg p-2 text-left text-xs transition ${n.read ? 'bg-white hover:bg-slate-50' : 'bg-amber-50/60 hover:bg-amber-50'}`}
                          >
                            <div className="font-semibold text-[#0B1F3A]">{n.title}</div>
                            <div className="text-slate-500">{n.message}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <p className='text-xs text-[#0B1F3A]/65 mt-1'>Live database management - changes reflect on TRS TEXTILE storefront immediately.</p>
          </div>
          </div>
          <button type='button' onClick={() => void loadAllAdminData()} disabled={loading} className='shrink-0 whitespace-nowrap inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer'>
            <RefreshCw className={'w-3.5 h-3.5 ' + (loading ? 'animate-spin' : '')} />
            <span>{loading ? 'Syncing...' : 'Retry Sync'}</span>
          </button>
        </div>

        {errorMsg && (
          <div className='mb-6 bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-3 min-w-0'>
            <span>API Error: {errorMsg}</span>
            <button type='button' onClick={() => void loadAllAdminData()} className='underline font-semibold cursor-pointer'>Retry</button>
          </div>
        )}

        {activeTab === 'overview' && (
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
            <div className='bg-white border border-[#E5E0D6] p-5'><p className='text-xs uppercase tracking-wider text-[#0B1F3A]/60'>Revenue</p><p className='font-sans text-2xl text-[#0B1F3A] mt-2'>{formatPKR ? formatPKR(revenueVal) : 'PKR ' + revenueVal.toLocaleString()}</p></div>
            <div className='bg-white border border-[#E5E0D6] p-5'><p className='text-xs uppercase tracking-wider text-[#0B1F3A]/60'>Orders</p><p className='font-sans text-2xl text-[#0B1F3A] mt-2'>{ordersVal}</p></div>
            <div className='bg-white border border-[#E5E0D6] p-5'><p className='text-xs uppercase tracking-wider text-[#0B1F3A]/60'>Products</p><p className='font-sans text-2xl text-[#0B1F3A] mt-2'>{productsVal}</p></div>
            <div className='bg-white border border-[#E5E0D6] p-5'><p className='text-xs uppercase tracking-wider text-[#0B1F3A]/60'>Customers</p><p className='font-sans text-2xl text-[#0B1F3A] mt-2'>{customersVal}</p></div>
          </div>
        )}

        {activeTab === 'orders' && (
          <OrdersManagement />
        )}

        {activeTab === 'categories' && (
          <CategoriesManagement />
        )}

        {activeTab === 'products' && (
          <ProductsManagement />
        )}

        {activeTab === 'customers' && (
          <CustomersManagement onCustomersChange={(list) => setCustomers(list as any)} />
        )}

        {activeTab === 'reviews' && (
        <AdminReviewsManagement token={typeof getAuthToken === 'function' ? (getAuthToken() ?? undefined) : undefined} />
      )}
        {activeTab === 'inquiries' && (
          <AdminInquiriesManagement token={typeof getAuthToken === 'function' ? (getAuthToken() ?? undefined) : undefined} />
        )}

        {activeTab === 'promotions' && (
          <AdminPromotionsManagement />
        )}
        {activeTab === 'banners' && (
          <AdminBannersManagement />
        )}
        {activeTab === 'settings' && (
          <AdminSettingsManagement />
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;




