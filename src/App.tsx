/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { LoginPage, RegisterPage, ForgotPasswordPage } from './pages/AuthPages';
import { AccountPage, MyOrdersPage, OrderDetailPage, WishlistPage } from './pages/AccountPages';
import { AboutPage, ContactPage, PolicyPage } from './pages/InfoPages';
import RefundPolicyPage from './pages/RefundPolicyPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsPage from './pages/TermsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'TRS TEXTILES — Premium Unstitched Fabrics & Apparel',
  '/products': 'All Fabrics & Collections | TRS TEXTILES',
  '/new-arrivals': 'New Arrivals | TRS TEXTILES',
  '/featured': 'Featured Collections | TRS TEXTILES',
  '/sale': 'Sale & Promotions | TRS TEXTILES',
  '/cart': 'Shopping Bag | TRS TEXTILES',
  '/checkout': 'Secure Checkout | TRS TEXTILES',
  '/track-order': 'Track Your Order | TRS TEXTILES',
  '/login': 'Sign In | TRS TEXTILES',
  '/register': 'Create Account | TRS TEXTILES',
  '/forgot-password': 'Reset Password | TRS TEXTILES',
  '/account': 'My Account | TRS TEXTILES',
  '/account/orders': 'My Orders | TRS TEXTILES',
  '/wishlist': 'Saved Wishlist | TRS TEXTILES',
  '/about': 'About Us | TRS TEXTILES',
  '/contact': 'Contact Us | TRS TEXTILES',
  '/privacy-policy': 'Privacy Policy | TRS Textiles',
  '/terms-conditions': 'Terms of Service | TRS Textiles',
  '/shipping-return-policy': 'Shipping & Return Policy | TRS TEXTILES',
  '/refund-policy': 'Refund Policy | TRS Textiles',
  '/return-policy': 'Refund Policy | TRS Textiles',
  '/shipping-policy': 'Refund Policy | TRS Textiles',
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
      document.title = `${titled} Collection | TRS TEXTILES`;
    } else if (pathname.startsWith('/admin')) {
      document.title = 'Admin Studio | TRS TEXTILES';
    }
  }, [pathname, search]);
  return null;
}

function StorefrontRoutes() {
  const { pathname } = useLocation();
  const hideLayout = pathname === '/login' || pathname.startsWith('/admin');
  return hideLayout ? (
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
  ) : (
    <Layout><Routes>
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
      </Routes></Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <StoreProvider>
          <RouteEffects />
          <Routes>
            <Route path="/admin/*" element={<AdminDashboard />} />
            <Route path="/*" element={<StorefrontRoutes />} />
          </Routes>
        </StoreProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
