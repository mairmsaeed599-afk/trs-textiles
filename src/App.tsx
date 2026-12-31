import { lazy, Suspense } from 'react';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
const CatalogPage = lazy(() => import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage })));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })));
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const TrackOrderPage = lazy(() => import('./pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage })));
const LoginPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })));
const AccountPage = lazy(() => import('./pages/AccountPages').then((m) => ({ default: m.AccountPage })));
const MyOrdersPage = lazy(() => import('./pages/AccountPages').then((m) => ({ default: m.MyOrdersPage })));
const OrderDetailPage = lazy(() => import('./pages/AccountPages').then((m) => ({ default: m.OrderDetailPage })));
const WishlistPage = lazy(() => import('./pages/AccountPages').then((m) => ({ default: m.WishlistPage })));
const AboutPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.ContactPage })));
const PolicyPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PolicyPage })));
const RefundPolicyPage = lazy(() => import('./pages/RefundPolicyPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));

const ROUTE_TITLES: Record<string, string> = {
  '/': 'TRS TEXTILE â€” Premium Unstitched Fabrics & Apparel',
  '/products': 'All Fabrics & Collections | TRS TEXTILE',
  '/new-arrivals': 'New Arrivals | TRS TEXTILE',
  '/featured': 'Featured Collections | TRS TEXTILE',
  '/sale': 'Sale & Promotions | TRS TEXTILE',
  '/cart': 'Shopping Bag | TRS TEXTILE',
  '/checkout': 'Secure Checkout | TRS TEXTILE',
  '/track-order': 'Track Your Order | TRS TEXTILE',
  '/login': 'Sign In | TRS TEXTILE',
  '/register': 'Create Account | TRS TEXTILE',
  '/forgot-password': 'Reset Password | TRS TEXTILE',
  '/account': 'My Account | TRS TEXTILE',
  '/account/orders': 'My Orders | TRS TEXTILE',
  '/wishlist': 'Saved Wishlist | TRS TEXTILE',
  '/about': 'About Us | TRS TEXTILE',
  '/contact': 'Contact Us | TRS TEXTILE',
  '/privacy-policy': 'Privacy Policy | TRS Textile',
  '/terms-conditions': 'Terms of Service | TRS Textile',
  '/shipping-return-policy': 'Shipping & Return Policy | TRS TEXTILE',
  '/refund-policy': 'Refund Policy | TRS Textile',
  '/return-policy': 'Refund Policy | TRS Textile',
  '/shipping-policy': 'Refund Policy | TRS Textile',
};

function RouteEffects() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    if (ROUTE_TITLES[pathname]) {
      document.title = ROUTE_TITLES[pathname];
    } else if (pathname.startsWith('/category/')) {
      const slug = pathname.replace('/category/', '').replace(/-/g, ' ');
      const titled = slug.replace(/\b\w/g, (c) => c.toUpperCase());
      document.title = `${titled} Collection | TRS TEXTILE`;
    } else if (pathname.startsWith('/admin')) {
      document.title = 'Admin Studio | TRS TEXTILE';
    }
  }, [pathname, search]);
  return null;
}

function StorefrontRoutes() {
  const { pathname } = useLocation();
  const hideLayout = pathname === '/login' || pathname.startsWith('/admin');
  return hideLayout ? (
    <Suspense fallback={null}>
    <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/category/:slug" element={<CatalogPage mode="category" />} />
        <Route path="/men" element={<Navigate to="/category/men" replace />} />
        <Route path="/women" element={<Navigate to="/category/women" replace />} />
        <Route path="/kids" element={<Navigate to="/category/kids" replace />} />
        <Route path="/products" element={<CatalogPage mode="all" />} />
        <Route path="/new-arrivals" element={<CatalogPage mode="new-arrivals" />} />
        <Route path="/featured" element={<CatalogPage mode="featured" />} />
        <Route path="/sale" element={<CatalogPage mode="sale" />} />
        <Route path="/product/:slug" element={<ProductDetailPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/track-order" element={<TrackOrderPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/account/orders" element={<MyOrdersPage />} />
        <Route path="/account/orders/:id" element={<OrderDetailPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms-conditions" element={<TermsPage />} />
        <Route path="/shipping-return-policy" element={<PolicyPage type="shipping" />} />
        <Route path="/refund-policy" element={<RefundPolicyPage />} />
        <Route path="/return-policy" element={<RefundPolicyPage />} />
        <Route path="/shipping-policy" element={<RefundPolicyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  ) : (
    <Layout><Suspense fallback={null}><Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/category/:slug" element={<CatalogPage mode="category" />} />
        <Route path="/men" element={<Navigate to="/category/men" replace />} />
        <Route path="/women" element={<Navigate to="/category/women" replace />} />
        <Route path="/kids" element={<Navigate to="/category/kids" replace />} />
        <Route path="/products" element={<CatalogPage mode="all" />} />
        <Route path="/new-arrivals" element={<CatalogPage mode="new-arrivals" />} />
        <Route path="/featured" element={<CatalogPage mode="featured" />} />
        <Route path="/sale" element={<CatalogPage mode="sale" />} />
        <Route path="/product/:slug" element={<ProductDetailPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/track-order" element={<TrackOrderPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/account/orders" element={<MyOrdersPage />} />
        <Route path="/account/orders/:id" element={<OrderDetailPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms-conditions" element={<TermsPage />} />
        <Route path="/shipping-return-policy" element={<PolicyPage type="shipping" />} />
        <Route path="/refund-policy" element={<RefundPolicyPage />} />
        <Route path="/return-policy" element={<RefundPolicyPage />} />
        <Route path="/shipping-policy" element={<RefundPolicyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes></Suspense></Layout>
  );
}

function RequireAdminRoute({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'checking' | 'allowed' | 'denied'>('checking');

  useEffect(() => {
    let active = true;
    const token =
      localStorage.getItem('trs_admin_token') ||
      localStorage.getItem('admin_token') ||
      localStorage.getItem('token') ||
      '';
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

    fetch('/api/auth/me', { credentials: 'include', headers })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) return setStatus('denied');
        const data = await res.json().catch(() => null);
        const role = data?.user?.role ?? data?.role;
        setStatus(role === 'admin' ? 'allowed' : 'denied');
      })
      .catch(() => {
        if (active) setStatus('denied');
      });

    return () => {
      active = false;
    };
  }, []);

  if (status === 'checking') return null;
  if (status === 'denied') return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <StoreProvider>
          <RouteEffects />
          <Routes>

            <Route path="/admin/*" element={<RequireAdminRoute><Suspense fallback={null}><AdminDashboard /></Suspense></RequireAdminRoute>} />
            <Route path="/*" element={<StorefrontRoutes />} />
          </Routes>
        </StoreProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
