import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ArrowRight, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../api';
import { SafeImage } from '../components/SafeImage';

export function CartPage() {
  const { cart, cartSubtotal, updateCartQuantity, removeCartItem, storefront } = useStore();

  const freeThreshold = Number(storefront?.settings?.free_shipping_threshold || 5000);
  const stdFee = Number(storefront?.settings?.standard_shipping_fee || 250);
  const allItemsFreeShipping = cart.length > 0 && cart.every((item) => Boolean(item.product?.free_shipping));
  const shippingCost = cart.length === 0 ? 0 : allItemsFreeShipping ? 0 : stdFee;
  const total = cartSubtotal + shippingCost;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium mb-1">
          TRS TEXTILE Bag
        </p>
        <h1 className="font-sans text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          Shopping Cart
        </h1>
      </div>

      {cart.length === 0 ? (
        <div className="bg-white border border-[#E5E0D6] p-14 text-center">
          <ShoppingBag className="w-12 h-12 text-[#0B1F3A]/25 mx-auto mb-4" strokeWidth={1.5} />
          <h2 className="font-sans text-2xl text-[#0B1F3A] mb-2">Your cart is currently empty</h2>
          <p className="text-sm text-[#0B1F3A]/65 mb-7 max-w-md mx-auto">
            Discover our Men’s Boski &amp; Egyptian Cotton, Women’s Embroidered Lawn &amp; Velvet, and Kids’ collections.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-7 py-3 bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#16325B]"
          >
            Continue Shopping
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-[#E5E0D6] divide-y divide-[#F1ECE3]">
            {cart.map((item) => {
              const unitPrice = item.discount_price ?? item.price;
              const itemFreeShipping = Boolean(item.product?.free_shipping);
              return (
                <div key={item.id} className="p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                  <Link to={`/product/${item.slug}`} className="w-24 h-24 shrink-0 bg-[#F1ECE3] overflow-hidden">
                    <SafeImage src={item.image} alt={item.name} className="w-full h-full object-cover object-top" />
                  </Link>
                  <div className="flex-1 min-w-0">
                  {itemFreeShipping && (
                    <span className="inline-block mb-1 rounded bg-[#0B1F3A]/90 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#F8F6F2]">
                      Free Delivery
                    </span>
                  )}
                    <p className="text-xs text-[#0B1F3A]/55">{item.fabric_type} · SKU {item.sku}</p>
                    <Link
                      to={`/product/${item.slug}`}
                      className="font-sans text-lg font-semibold text-[#0B1F3A] hover:text-[#A68218]"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-[#0B1F3A]/65 mt-1">
                      {[item.selected_color, item.selected_size].filter(Boolean).join(' · ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-6 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="inline-flex items-center border border-[#E5E0D6]">
                      <button
                        type="button"
                        onClick={() => void updateCartQuantity(item.id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#F8F6F2] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-sm font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => void updateCartQuantity(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#F8F6F2] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right tabular-nums min-w-[90px]">
                      <p className="font-semibold text-[#0B1F3A]">{formatPKR(unitPrice * item.quantity)}</p>
                      <p className="text-xs text-[#0B1F3A]/50">{formatPKR(unitPrice)} each</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void removeCartItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="p-2 text-[#0B1F3A]/45 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 bg-white border border-[#E5E0D6] p-6 space-y-5 sticky top-24">
            <h2 className="font-sans text-xl font-semibold text-[#0B1F3A] border-b border-[#F1ECE3] pb-3">
              Order Summary
            </h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#0B1F3A]/70">Subtotal</span>
                <span className="font-medium tabular-nums">{formatPKR(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#0B1F3A]/70">Nationwide Shipping</span>
                <span className="font-medium tabular-nums">
                  {shippingCost === 0 ? 'Free' : formatPKR(shippingCost)}
                </span>
              </div>
              {shippingCost > 0 && (
                <p className="text-xs text-[#A68218]">
                  Add {formatPKR(freeThreshold - cartSubtotal)} more to unlock free shipping.
                </p>
              )}
              <div className="flex justify-between pt-3 border-t border-[#F1ECE3] text-base font-semibold text-[#0B1F3A]">
                <span>Estimated Total</span>
                <span className="tabular-nums">{formatPKR(total)}</span>
              </div>
            </div>

            <Link
              to="/checkout"
              className="w-full py-3.5 px-5 bg-[#0B1F3A] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#16325B] transition-colors"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4 text-[#C9A227]" />
            </Link>
            <Link
              to="/products"
              className="block text-center text-xs text-[#0B1F3A]/65 hover:text-[#0B1F3A]"
            >
              ← Continue browsing fabrics
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
