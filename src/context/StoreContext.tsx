import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, setAuthToken } from '../api';
import type { CartItem, Product, StorefrontData, User } from '../types';

const GUEST_CART_KEY = 'trs_guest_cart_v1';
const GUEST_WISHLIST_KEY = 'trs_guest_wishlist_v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  user: User | null;
  authReady: boolean;
  storefront: StorefrontData | null;
  storefrontLoading: boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  wishlistIds: number[];
  wishlistProducts: Product[];
  refreshStorefront: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  setSession: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  addToCart: (product: Product, quantity?: number, color?: string, size?: string) => Promise<boolean>;
  updateCartQuantity: (itemId: number | string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: number | string) => Promise<void>;
  clearCart: () => void;
  toggleWishlist: (product: Product) => Promise<void>;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [storefront, setStorefront] = useState<StorefrontData | null>(null);
  const [storefrontLoading, setStorefrontLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(GUEST_CART_KEY, []));
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>(() =>
    readStorage<Product[]>(GUEST_WISHLIST_KEY, [])
  );
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const refreshStorefront = useCallback(async () => {
    const cacheKey = 'trs_storefront_cache_v1';
    try {
      const cachedRaw = sessionStorage.getItem(cacheKey);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as StorefrontData;
        if (cached && Array.isArray(cached.categories) && cached.categories.length > 0) {
          setStorefront(cached);
        }
      }
    } catch {
      // ignore storage errors
    }

    const delays = [0, 1200, 2500, 4500];
    try {
      for (let i = 0; i < delays.length; i++) {
        if (delays[i] > 0) {
          await new Promise((r) => setTimeout(r, delays[i]));
        }
        try {
          const data = await apiRequest<StorefrontData>('/api/storefront');
          if (data && Array.isArray(data.categories)) {
            setStorefront(data);
            if (data.categories.length > 0 || (Array.isArray(data.products) && data.products.length > 0)) {
              try {
                sessionStorage.setItem(cacheKey, JSON.stringify(data));
              } catch {
                // ignore storage quota errors
              }
            }
            return;
          }
        } catch {
          // retry with backoff on cold start / transient DB wake-up
        }
      }
    } finally {
      setStorefrontLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiRequest<{ items: CartItem[] }>('/api/cart');
      setCart(data.items);
    } catch {
      // ignore
    }
  }, [user]);

  const refreshWishlist = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiRequest<{ products: Product[] }>('/api/wishlist');
      setWishlistProducts(data.products);
    } catch {
      // ignore
    }
  }, [user]);

  // Persist guest cart & wishlist across page reloads
  useEffect(() => {
    if (!user && authReady) {
      writeStorage(GUEST_CART_KEY, cart);
    }
  }, [cart, user, authReady]);

  useEffect(() => {
    if (!user && authReady) {
      writeStorage(GUEST_WISHLIST_KEY, wishlistProducts);
    }
  }, [wishlistProducts, user, authReady]);

  // Hydrate storefront & persistent HttpOnly cookie session on initial load
  useEffect(() => {
    void refreshStorefront();
    let cancelled = false;
    apiRequest<{ user: User }>('/api/auth/me')
      .then(async (res) => {
        if (cancelled) return;
        setUser(res.user);
        try {
          const [cartRes, wishRes] = await Promise.all([
            apiRequest<{ items: CartItem[] }>('/api/cart'),
            apiRequest<{ products: Product[] }>('/api/wishlist'),
          ]);
          if (!cancelled) {
            setCart(cartRes.items);
            setWishlistProducts(wishRes.products);
          }
        } catch {
          // ignore
        }
      })
      .catch(() => {
        // guest session
      })
      .finally(() => {
        if (!cancelled) setAuthReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshStorefront]);

  // Optionally attach Google Analytics 4 when configured in Admin Website Settings
  useEffect(() => {
    const gaId = storefront?.settings?.google_analytics_id?.trim();
    if (!gaId || !/^G-[A-Z0-9]{6,16}$/i.test(gaId)) return;
    if (document.getElementById('trs-ga-script')) return;
    const script = document.createElement('script');
    script.id = 'trs-ga-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);
    const win = window as unknown as { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
    win.dataLayer = win.dataLayer || [];
    win.gtag = (...args: unknown[]) => {
      win.dataLayer?.push(args);
    };
    win.gtag('js', new Date());
    win.gtag('config', gaId);
  }, [storefront?.settings?.google_analytics_id]);

  const setSession = useCallback(
    async (token: string, nextUser: User) => {
      setAuthToken(token);
      setUser(nextUser);

      // Sync any guest cart items into database cart
      const guestCart = readStorage<CartItem[]>(GUEST_CART_KEY, cart);
      if (guestCart.length > 0) {
        try {
          await apiRequest('/api/cart/sync', {
            method: 'POST',
            body: JSON.stringify({
              items: guestCart.map((c) => ({
                product_id: c.product_id,
                quantity: c.quantity,
                selected_color: c.selected_color,
                selected_size: c.selected_size,
              })),
            }),
          });
          writeStorage(GUEST_CART_KEY, []);
        } catch {
          // ignore sync errors
        }
      }

      // Sync guest wishlist items if any
      const guestWish = readStorage<Product[]>(GUEST_WISHLIST_KEY, []);
      if (guestWish.length > 0) {
        writeStorage(GUEST_WISHLIST_KEY, []);
      }

      try {
        const [cartRes, wishRes] = await Promise.all([
          apiRequest<{ items: CartItem[] }>('/api/cart'),
          apiRequest<{ products: Product[] }>('/api/wishlist'),
        ]);
        setCart(cartRes.items);
        setWishlistProducts(wishRes.products);
      } catch {
        // ignore
      }
    },
    [cart]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    setAuthToken(null);
    setUser(null);
    setCart([]);
    setWishlistProducts([]);
    writeStorage(GUEST_CART_KEY, []);
    writeStorage(GUEST_WISHLIST_KEY, []);
    showToast('You have been signed out.', 'info');
  }, [showToast]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1, color?: string, size?: string) => {
      const chosenColor = color ?? (Array.isArray(product.colors) ? product.colors[0] : '') ?? '';
      const chosenSize = size ?? (Array.isArray(product.sizes) ? product.sizes[0] : '') ?? '';

      if (user) {
        try {
          await apiRequest('/api/cart', {
            method: 'POST',
            body: JSON.stringify({
              product_id: product.id,
              quantity,
              selected_color: chosenColor,
              selected_size: chosenSize,
            }),
          });
          await refreshCart();
          setCartDrawerOpen(true);
          showToast(`Added "${product.name}" to your bag.`);
          return true;
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Unable to add item to bag.', 'error');
          return false;
        }
      } else {
        setCart((prev) => {
          const key = `${product.id}-${chosenColor}-${chosenSize}`;
          const existing = prev.find((i) => i.id === key);
          if (existing) {
            return prev.map((i) =>
              i.id === key ? { ...i, quantity: Math.min(product.stock_quantity || 20, i.quantity + quantity) } : i
            );
          }
          return [
            ...prev,
            {
              id: key,
              product_id: product.id,
              quantity,
              selected_color: chosenColor,
              selected_size: chosenSize,
              name: product.name,
              slug: product.slug,
              sku: product.sku,
              price: product.price,
              discount_price: product.discount_price,
              image: (Array.isArray(product.images) ? product.images[0] : '') || '',
              stock_quantity: product.stock_quantity,
              fabric_type: product.fabric_type,
            },
          ];
        });
        setCartDrawerOpen(true);
        showToast(`Added "${product.name}" to your bag.`);
        return true;
      }
    },
    [user, refreshCart, showToast]
  );

  const updateCartQuantity = useCallback(
    async (itemId: number | string, quantity: number) => {
      if (user) {
        try {
          await apiRequest(`/api/cart/${itemId}`, {
            method: 'PUT',
            body: JSON.stringify({ quantity }),
          });
          await refreshCart();
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Could not update cart.', 'error');
        }
      } else {
        setCart((prev) =>
          quantity <= 0
            ? prev.filter((i) => i.id !== itemId)
            : prev.map((i) => (i.id === itemId ? { ...i, quantity: Math.min(20, quantity) } : i))
        );
      }
    },
    [user, refreshCart, showToast]
  );

  const removeCartItem = useCallback(
    async (itemId: number | string) => {
      if (user) {
        try {
          await apiRequest(`/api/cart/${itemId}`, { method: 'DELETE' });
          await refreshCart();
          showToast('Item removed from bag.', 'info');
        } catch {
          showToast('Could not remove item.', 'error');
        }
      } else {
        setCart((prev) => prev.filter((i) => i.id !== itemId));
        showToast('Item removed from bag.', 'info');
      }
    },
    [user, refreshCart, showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    writeStorage(GUEST_CART_KEY, []);
  }, []);

  const toggleWishlist = useCallback(
    async (product: Product) => {
      if (!user) {
        setWishlistProducts((prev) => {
          const exists = prev.some((p) => p.id === product.id);
          if (exists) {
            showToast('Removed from wishlist.', 'info');
            return prev.filter((p) => p.id !== product.id);
          }
          showToast('Saved to wishlist. Sign in to sync across devices.');
          return [product, ...prev];
        });
        return;
      }
      try {
        const res = await apiRequest<{ wishlisted: boolean }>('/api/wishlist/toggle', {
          method: 'POST',
          body: JSON.stringify({ product_id: product.id }),
        });
        await refreshWishlist();
        showToast(res.wishlisted ? 'Saved to your wishlist.' : 'Removed from your wishlist.', 'info');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Wishlist update failed.', 'error');
      }
    },
    [user, refreshWishlist, showToast]
  );

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (acc, item) => acc + (item.discount_price ?? item.price) * item.quantity,
    0
  );
  const wishlistIds = wishlistProducts.map((p) => p.id);

  return (
    <StoreContext.Provider
      value={{
        user,
        authReady,
        storefront,
        storefrontLoading,
        cart,
        cartCount,
        cartSubtotal,
        cartDrawerOpen,
        setCartDrawerOpen,
        wishlistIds,
        wishlistProducts,
        refreshStorefront,
        refreshCart,
        refreshWishlist,
        setSession,
        logout,
        addToCart,
        updateCartQuantity,
        removeCartItem,
        clearCart,
        toggleWishlist,
        showToast,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none print:hidden"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 text-sm font-medium shadow-lg border transition-all ${
              t.type === 'error'
                ? 'bg-[#7F1D1D] text-white border-[#991B1B]'
                : t.type === 'info'
                  ? 'bg-[#0B1F3A] text-white border-[#C9A227]/40'
                  : 'bg-[#0B1F3A] text-white border-[#C9A227]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}



