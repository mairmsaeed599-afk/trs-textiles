import { Link } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../api';
import { SafeImage } from './SafeImage';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeCartItem,
    storefront,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const freeThreshold = Number(storefront?.settings?.free_shipping_threshold || 5000);
  const remaining = Math.max(0, freeThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0B1F3A]/45 backdrop-blur-[1px]"
        onClick={() => setCartDrawerOpen(false)}
      />

      <aside
        aria-label="Shopping Bag"
        className="relative z-10 w-full max-w-md bg-[#F8F6F2] h-full flex flex-col shadow-2xl border-l border-[#E5E0D6]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#E5E0D6]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#0B1F3A]" strokeWidth={1.75} />
            <h2 className="font-serif text-lg font-semibold text-[#0B1F3A]">
              Shopping Bag ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="w-9 h-9 flex items-center justify-center text-[#0B1F3A]/70 hover:text-[#0B1F3A] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Notice */}
        <div className="px-6 py-2.5 bg-[#0B1F3A] text-white text-xs">
          {remaining === 0 ? (
            <span>Complimentary nationwide delivery unlocked on your order.</span>
          ) : (
            <span>
              Add <strong className="text-[#C9A227] tabular-nums">{formatPKR(remaining)}</strong> more for free
              delivery across Pakistan.
            </span>
          )}
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#0B1F3A]/25 mb-3" strokeWidth={1.5} />
              <p className="font-serif text-lg text-[#0B1F3A] mb-1">Your shopping bag is empty</p>
              <p className="text-sm text-[#0B1F3A]/60 mb-6 max-w-xs">
                Explore our signature unstitched fabrics and seasonal collections for Men, Women, and Kids.
              </p>
              <Link
                to="/products"
                onClick={() => setCartDrawerOpen(false)}
                className="px-5 py-2.5 bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#16325B] transition-colors"
              >
                Browse Collections
              </Link>
            </div>
          ) : (
            cart.map((item) => {
              const unitPrice = item.discount_price ?? item.price;
              return (
                <div
                  key={item.id}
                  className="flex gap-4 bg-white p-3.5 border border-[#E5E0D6]"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={() => setCartDrawerOpen(false)}
                    className="w-20 h-20 shrink-0 bg-[#F1ECE3] overflow-hidden"
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={() => setCartDrawerOpen(false)}
                        className="font-serif text-sm font-semibold text-[#0B1F3A] hover:text-[#A68218] line-clamp-2"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => void removeCartItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#0B1F3A]/40 hover:text-red-700 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#0B1F3A]/60 mt-1">
                      {[item.selected_color, item.selected_size].filter(Boolean).join(' · ') || item.fabric_type}
                    </p>
                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-[#E5E0D6]">
                        <button
                          type="button"
                          onClick={() => void updateCartQuantity(item.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-7 h-7 flex items-center justify-center text-[#0B1F3A] hover:bg-[#F8F6F2] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => void updateCartQuantity(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="w-7 h-7 flex items-center justify-center text-[#0B1F3A] hover:bg-[#F8F6F2] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#0B1F3A] tabular-nums">
                        {formatPKR(unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="bg-white border-t border-[#E5E0D6] px-6 py-5 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#0B1F3A]/70">Subtotal</span>
              <span className="font-semibold text-base text-[#0B1F3A] tabular-nums">
                {formatPKR(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#0B1F3A]/55">
              Shipping and promotional coupon discounts are calculated at checkout. Cash on Delivery available nationwide.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="py-3 px-4 border border-[#0B1F3A] text-[#0B1F3A] text-sm font-medium text-center hover:bg-[#F8F6F2] transition-colors"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={() => setCartDrawerOpen(false)}
                className="py-3 px-4 bg-[#0B1F3A] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#16325B] transition-colors"
              >
                Checkout
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
