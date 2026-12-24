import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Package, Heart, User as UserIcon, LogOut, ShieldCheck, ArrowRight, Printer, XCircle } from 'lucide-react';
import { apiRequest, formatPKR } from '../api';
import { useStore } from '../context/StoreContext';
import type { Order } from '../types';
import { ProductCard } from '../components/ProductCard';
import { InvoiceModal } from '../components/InvoiceModal';
import { SafeImage } from '../components/SafeImage';

export function AccountPage() {
  const storeCtx = useStore() as ReturnType<typeof useStore> & { setSession?: (token: string, user: NonNullable<ReturnType<typeof useStore>['user']>) => void };
  const { user, logout, showToast } = storeCtx;
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [city, setCity] = useState(user?.city || '');
  const [postalCode, setPostalCode] = useState(user?.postal_code || '');
  const [marketingOptIn, setMarketingOptIn] = useState(Boolean((user as { marketingOptIn?: boolean } | null)?.marketingOptIn));
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || '');
      setAddress(user.address || '');
      setCity(user.city || '');
      setPostalCode(user.postal_code || '');
      setMarketingOptIn(Boolean((user as { marketingOptIn?: boolean }).marketingOptIn));
    }
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#0B1F3A] mb-3">Sign In Required</h1>
        <p className="text-sm text-[#0B1F3A]/65 mb-6">
          Please sign in to manage your TRS Textiles profile, addresses, and order history.
        </p>
        <Link to="/login" className="px-7 py-3 bg-[#0B1F3A] text-white text-sm font-medium">
          Sign In
        </Link>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ user?: NonNullable<typeof user> }>('/api/account/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, phone, address, city, postal_code: postalCode, marketingOptIn }),
      });
      if (res?.user && typeof storeCtx.setSession === 'function') {
        const currentToken = localStorage.getItem('trs_token') || '';
        storeCtx.setSession(currentToken, res.user);
      }
      showToast('Profile details saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      await apiRequest('/api/account/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password changed successfully.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password update failed.', 'error');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium mb-1">Member Portal</p>
          <h1 className="font-serif text-3xl font-semibold text-[#0B1F3A]">My Account</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            void logout();
            navigate('/');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#E5E0D6] bg-white text-xs font-medium text-[#0B1F3A] hover:border-[#0B1F3A] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3 space-y-2">
          <Link
            to="/account"
            className="flex items-center gap-3 px-4 py-3 bg-[#0B1F3A] text-white text-sm font-medium"
          >
            <UserIcon className="w-4 h-4 text-[#C9A227]" />
            Profile &amp; Address
          </Link>
          <Link
            to="/account/orders"
            className="flex items-center gap-3 px-4 py-3 bg-white border border-[#E5E0D6] text-sm font-medium text-[#0B1F3A] hover:border-[#0B1F3A]"
          >
            <Package className="w-4 h-4 text-[#C9A227]" />
            My Orders
          </Link>
          <Link
            to="/wishlist"
            className="flex items-center gap-3 px-4 py-3 bg-white border border-[#E5E0D6] text-sm font-medium text-[#0B1F3A] hover:border-[#0B1F3A]"
          >
            <Heart className="w-4 h-4 text-[#C9A227]" />
            Saved Wishlist
          </Link>
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="flex items-center gap-3 px-4 py-3 bg-[#C9A227] text-[#0B1F3A] text-sm font-semibold"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Dashboard
            </Link>
          )}
        </aside>

        <div className="lg:col-span-9 space-y-6">
          <form onSubmit={handleSaveProfile} className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-xl font-semibold text-[#0B1F3A] border-b border-[#F1ECE3] pb-3">
              Personal &amp; Delivery Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">Email Address</label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] bg-[#F8F6F2] text-sm text-[#0B1F3A]/60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">Shipping Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">Postal Code</label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
            </div>
            <label className="flex items-center justify-between gap-4 pt-3 border-t border-[#F1ECE3] cursor-pointer">
              <div>
                <p className="text-sm font-medium text-[#0B1F3A]">Marketing preferences</p>
                <p className="text-xs text-[#0B1F3A]/60">Email me with new fabric drops, restocks, and offers.</p>
              </div>
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="w-4 h-4 accent-[#0B1F3A]"
              />
            </label>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#16325B] cursor-pointer"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          <form onSubmit={handleChangePassword} className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-xl font-semibold text-[#0B1F3A] border-b border-[#F1ECE3] pb-3">
              Update Password
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">New Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingPass}
              className="px-6 py-2.5 border border-[#0B1F3A] text-[#0B1F3A] text-sm font-semibold hover:bg-[#0B1F3A] hover:text-white transition-colors cursor-pointer"
            >
              {savingPass ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function MyOrdersPage() {
  const { user } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ orders: Order[] }>('/api/orders')
      .then((res) => setOrders(res.orders))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#0B1F3A] mb-3">Sign In To View Orders</h1>
        <Link to="/login" className="px-7 py-3 bg-[#0B1F3A] text-white text-sm font-medium">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium mb-1">Order History</p>
          <h1 className="font-serif text-3xl font-semibold text-[#0B1F3A]">My Orders</h1>
        </div>
        <Link to="/account" className="text-sm text-[#0B1F3A]/70 hover:text-[#0B1F3A]">
          ← Back to Account
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-[#0B1F3A]/60">Loading your orders...</p>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-[#E5E0D6] p-12 text-center">
          <p className="font-serif text-xl text-[#0B1F3A] mb-2">No orders placed yet</p>
          <p className="text-sm text-[#0B1F3A]/65 mb-6">Explore our fabric collections to place your first order.</p>
          <Link to="/products" className="px-6 py-2.5 bg-[#0B1F3A] text-white text-sm font-medium">
            Shop Fabrics
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="bg-white border border-[#E5E0D6] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-mono text-sm font-semibold text-[#0B1F3A]">{ord.order_number}</p>
                <p className="text-xs text-[#0B1F3A]/60 mt-1">
                  {new Date(ord.created_at).toLocaleDateString('en-PK', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}{' '}
                  · {ord.items?.length || 0} item(s) · {ord.city}
                </p>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums text-[#0B1F3A]">
                    {formatPKR(ord.total_amount)}
                  </p>
                  <p className="text-xs capitalize text-[#A68218] font-medium">{ord.order_status}</p>
                </div>
                <Link
                  to={`/account/orders/${ord.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#0B1F3A] text-xs font-semibold text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white transition-colors"
                >
                  Details
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, storefront, refreshStorefront, showToast } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showInvoice, setShowInvoice] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = () => {
    if (!user || !id) return;
    setLoading(true);
    apiRequest<{ order: Order }>(`/api/orders/${id}`)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load order.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
  }, [user, id]);

  const handleCancelOrder = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      await apiRequest(`/api/orders/${order.id}/cancel`, { method: 'POST' });
      showToast(`Order ${order.order_number} cancelled.`);
      setConfirmingCancel(false);
      loadOrder();
      void refreshStorefront();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not cancel order.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <Link to="/login" className="px-7 py-3 bg-[#0B1F3A] text-white text-sm font-medium">
          Sign In
        </Link>
      </div>
    );
  }

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-16 text-sm">Loading order details...</div>;
  if (error || !order) {
    return <div className="max-w-4xl mx-auto px-4 py-16 text-sm text-red-700">{error || 'Order not found.'}</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium">Order Receipt</p>
          <h1 className="font-mono text-2xl sm:text-3xl font-semibold text-[#0B1F3A]">{order.order_number}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowInvoice(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#16325B] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#C9A227]" />
            Print Invoice
          </button>
          <Link to="/account/orders" className="text-sm text-[#0B1F3A]/70 hover:text-[#0B1F3A]">
            ← All Orders
          </Link>
        </div>
      </div>

      <div className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-[#F8F6F2] p-4">
          <div>
            <p className="text-xs text-[#0B1F3A]/55">Status</p>
            <p className="font-semibold capitalize text-[#A68218]">{order.order_status}</p>
          </div>
          <div>
            <p className="text-xs text-[#0B1F3A]/55">Payment</p>
            <p className="font-semibold capitalize">{order.payment_status}</p>
          </div>
          <div>
            <p className="text-xs text-[#0B1F3A]/55">Method</p>
            <p className="font-medium capitalize">{order.payment_method.replace(/_/g, ' ')}</p>
          </div>
          <div>
            <p className="text-xs text-[#0B1F3A]/55">Tracking</p>
            <p className="font-mono text-xs font-semibold">{order.tracking_number}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div className="space-y-1">
            <p className="font-semibold text-[#0B1F3A]">Shipping Address</p>
            <p className="text-[#0B1F3A]/75">
              {order.customer_name} · {order.customer_phone}
            </p>
            <p className="text-[#0B1F3A]/75">
              {order.shipping_address}, {order.city} {order.postal_code}
            </p>
          </div>

          {(order.payment_reference || order.payment_receipt_url) && (
            <div className="space-y-2">
              <p className="font-semibold text-[#0B1F3A]">Payment Verification</p>
              {order.payment_reference && (
                <p className="text-xs text-[#0B1F3A]/75">
                  Transaction Ref: <span className="font-mono font-semibold text-[#0B1F3A]">{order.payment_reference}</span>
                </p>
              )}
              {order.payment_receipt_url && (
                <a
                  href={order.payment_receipt_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block border border-[#E5E0D6] p-1 bg-[#F8F6F2]"
                >
                  <SafeImage
                    src={order.payment_receipt_url}
                    alt="Uploaded payment receipt"
                    className="w-24 h-24 object-cover"
                  />
                </a>
              )}
            </div>
          )}
        </div>

        <div className="divide-y divide-[#F1ECE3] border-y border-[#F1ECE3]">
          {(order.items || []).map((item, idx) => (
            <div key={idx} className="py-3.5 flex justify-between gap-4 text-sm">
              <div>
                <p className="font-medium text-[#0B1F3A]">{item.product_name}</p>
                <p className="text-xs text-[#0B1F3A]/60">
                  SKU {item.sku} · Qty {item.quantity} · {[item.selected_color, item.selected_size].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className="font-semibold tabular-nums">{formatPKR(item.line_total)}</span>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-[#0B1F3A]/70">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatPKR(order.subtotal)}</span>
          </div>
          {order.discount_amount > 0 && (
            <div className="flex justify-between text-[#166534]">
              <span>Coupon ({order.coupon_code})</span>
              <span className="tabular-nums">− {formatPKR(order.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between text-[#0B1F3A]/70">
            <span>Shipping</span>
            <span className="tabular-nums">{order.shipping_cost === 0 ? 'Free' : formatPKR(order.shipping_cost)}</span>
          </div>
          <div className="flex justify-between text-base font-semibold pt-2 border-t border-[#F1ECE3]">
            <span>Total</span>
            <span className="tabular-nums">{formatPKR(order.total_amount)}</span>
          </div>
        </div>

        {order.order_status === 'pending' && (
          <div className="pt-4 border-t border-[#F1ECE3]">
            {!confirmingCancel ? (
              <button
                type="button"
                onClick={() => setConfirmingCancel(true)}
                className="inline-flex items-center gap-2 px-4 py-2 border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                Cancel Pending Order
              </button>
            ) : (
              <div className="p-4 bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-red-900">
                  Are you sure you want to cancel order <strong className="font-mono">{order.order_number}</strong>? Reserved stock will be released.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={() => void handleCancelOrder()}
                    className="px-4 py-2 bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-50 cursor-pointer"
                  >
                    {cancelling ? 'Cancelling...' : 'Yes, Cancel Order'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingCancel(false)}
                    className="px-4 py-2 border border-[#E5E0D6] bg-white text-xs font-medium text-[#0B1F3A] cursor-pointer"
                  >
                    Keep Order
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showInvoice && (
        <InvoiceModal
          order={order}
          storeSettings={storefront?.settings || {}}
          onClose={() => setShowInvoice(false)}
        />
      )}
    </div>
  );
}

export function WishlistPage() {
  const { wishlistProducts } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium mb-1">Saved Fabrics</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          My Wishlist ({wishlistProducts.length})
        </h1>
      </div>

      {wishlistProducts.length === 0 ? (
        <div className="bg-white border border-[#E5E0D6] p-14 text-center">
          <Heart className="w-10 h-10 text-[#0B1F3A]/25 mx-auto mb-3" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-[#0B1F3A] mb-2">Your wishlist is empty</h2>
          <p className="text-sm text-[#0B1F3A]/65 mb-6">
            Tap the heart icon on any TRS Textiles fabric to keep it saved for later.
          </p>
          <Link to="/products" className="px-7 py-3 bg-[#0B1F3A] text-white text-sm font-medium">
            Explore Collections
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlistProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
