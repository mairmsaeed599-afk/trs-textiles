import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Tag,
  Truck,
  CreditCard,
  Building2,
  Smartphone,
  ShieldCheck,
  Upload,
  Printer,
  X,
} from 'lucide-react';
import { apiRequest, formatPKR } from '../api';
import { useStore } from '../context/StoreContext';
import type { Order, OrderItem } from '../types';
import { SafeImage } from '../components/SafeImage';
import { InvoiceModal } from '../components/InvoiceModal';

const PAKISTAN_CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Sialkot',
  'Gujranwala',
  'Hyderabad',
  'Bahawalpur',
];

type PaymentMethodKey = 'cod' | 'bank_transfer' | 'jazzcash_easypaisa' | 'card_gateway';

export function CheckoutPage() {
  const { cart, cartSubtotal, user, storefront, clearCart, refreshStorefront, showToast } = useStore();
  const settings = storefront?.settings || {};

  const enabledMethods = useMemo<PaymentMethodKey[]>(() => ['cod'], []);

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [city, setCity] = useState(user?.city || 'Lahore');
  const [postalCode, setPostalCode] = useState(user?.postal_code || '');
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [billingCountry, setBillingCountry] = useState('Pakistan');
  const [billingFirstName, setBillingFirstName] = useState('');
  const [billingLastName, setBillingLastName] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [billingApartment, setBillingApartment] = useState('');
  const [billingCity, setBillingCity] = useState('');
  const [billingPostalCode, setBillingPostalCode] = useState('');
  const [billingPhone, setBillingPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>(enabledMethods[0] || 'cod');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentReceiptUrl, setPaymentReceiptUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number; description: string } | null>(null);
  const [couponError, setCouponError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{ order: Order; items: OrderItem[] } | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);

  useEffect(() => {
    if (!enabledMethods.includes(paymentMethod)) {
      setPaymentMethod(enabledMethods[0]);
    }
  }, [enabledMethods, paymentMethod]);

  useEffect(() => {
    if (user) {
      setCustomerName((v) => v || user.name);
      setCustomerEmail((v) => v || user.email);
      setCustomerPhone((v) => v || user.phone);
      setShippingAddress((v) => v || user.address);
      setCity((v) => v || user.city || 'Lahore');
      setPostalCode((v) => v || user.postal_code);
    }
  }, [user]);

  const freeThreshold = Number(settings.free_shipping_threshold || 5000);
  const stdFee = Number(settings.standard_shipping_fee || 250);
  const discountAmount = appliedCoupon?.discountAmount || 0;
  const allItemsFreeShipping = cart.length > 0 && cart.every((item) => Boolean(item.product?.free_shipping));
  const shippingCost = cart.length === 0 ? 0 : allItemsFreeShipping ? 0 : stdFee;
  const grandTotal = Math.max(0, cartSubtotal - discountAmount + shippingCost);

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const res = await apiRequest<{
        coupon: { code: string; discountAmount: number; description: string };
      }>('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput.trim(), subtotal: cartSubtotal }),
      });
      setAppliedCoupon(res.coupon);
      showToast(`Coupon ${res.coupon.code} applied!`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon code.');
    }
  };

  const handleUploadReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingReceipt(true);
    try {
      const fd = new FormData();
      fd.append('receipt', file);
      const res = await apiRequest<{ url: string }>('/api/orders/receipt-upload', {
        method: 'POST',
        body: fd,
      });
      setPaymentReceiptUrl(res.url);
      showToast('Payment receipt uploaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Receipt upload failed.', 'error');
    } finally {
      setUploadingReceipt(false);
      e.target.value = '';
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (cart.length === 0) {
      setFormError('Your shopping bag is empty.');
      return;
    }
    setSubmitting(true);
    try {
      const needsReceipt = paymentMethod === 'bank_transfer' || paymentMethod === 'jazzcash_easypaisa';
      const res = await apiRequest<{ order: Order; items: OrderItem[] }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          shipping_address: shippingAddress,
          city,
          postal_code: postalCode,
          notes,
          payment_method: paymentMethod,
          billing_same_as_shipping: billingSameAsShipping,
          billing_country: billingSameAsShipping ? 'Pakistan' : billingCountry,
          billing_first_name: billingSameAsShipping ? '' : billingFirstName.trim(),
          billing_last_name: billingSameAsShipping ? '' : billingLastName.trim(),
          billing_address: billingSameAsShipping ? shippingAddress : [billingAddress.trim(), billingApartment.trim()].filter(Boolean).join(', '),
          billing_city: billingSameAsShipping ? city : billingCity.trim(),
          billing_postal_code: billingSameAsShipping ? postalCode : billingPostalCode.trim(),
          billing_phone: billingSameAsShipping ? customerPhone : billingPhone.trim(),
          payment_reference: needsReceipt ? paymentReference.trim() : '',
          payment_receipt_url: needsReceipt ? paymentReceiptUrl : '',
          coupon_code: appliedCoupon?.code || '',
          items: cart.map((c) => ({
            product_id: c.product_id,
            quantity: c.quantity,
            selected_color: c.selected_color,
            selected_size: c.selected_size,
          })),
        }),
      });
      setConfirmedOrder(res);
      clearCart();
      void refreshStorefront();
      showToast(`Order ${res.order.order_number} confirmed!`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not complete order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const { order, items } = confirmedOrder;
    const invoiceOrder: Order = { ...order, items };
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-[#E5E0D6] p-8 sm:p-10 space-y-6">
          <div className="flex items-start gap-4 border-b border-[#F1ECE3] pb-6">
            <CheckCircle2 className="w-10 h-10 text-[#166534] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs uppercase tracking-widest text-[#A68218] font-semibold">
                Order Confirmed — Preparing Shipment
              </p>
              <h1 className="font-sans text-3xl font-semibold text-[#0B1F3A] mt-1">
                Thank You, {order.customer_name}
              </h1>
              <p className="text-sm text-[#0B1F3A]/70 mt-1.5">
                Order <strong className="font-mono text-[#0B1F3A]">{order.order_number}</strong> has been
                received by our online fulfillment team.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F8F6F2] p-4 text-sm">
            <div>
              <p className="text-xs text-[#0B1F3A]/55">Order Number</p>
              <p className="font-mono font-semibold text-[#0B1F3A]">{order.order_number}</p>
            </div>
            <div>
              <p className="text-xs text-[#0B1F3A]/55">Tracking Reference</p>
              <p className="font-mono font-semibold text-[#0B1F3A]">{order.tracking_number}</p>
            </div>
            <div>
              <p className="text-xs text-[#0B1F3A]/55">Payment Method</p>
              <p className="font-semibold text-[#0B1F3A] capitalize">
                {order.payment_method.replace(/_/g, ' ')}
              </p>
            </div>
          </div>

          {order.payment_method === 'bank_transfer' && settings.bank_account_details && (
            <div className="p-4 bg-[#0B1F3A] text-white text-xs sm:text-sm space-y-1">
              <p className="font-semibold text-[#C9A227]">Direct Bank Transfer Instructions</p>
              <p>{settings.bank_account_details}</p>
              <p className="text-white/70">Please include your order number ({order.order_number}) in the transfer reference.</p>
            </div>
          )}

          {order.payment_method === 'jazzcash_easypaisa' && settings.jazzcash_account_details && (
            <div className="p-4 bg-[#0B1F3A] text-white text-xs sm:text-sm space-y-1">
              <p className="font-semibold text-[#C9A227]">JazzCash / EasyPaisa Transfer Instructions</p>
              <p>{settings.jazzcash_account_details}</p>
              <p className="text-white/70">Please include your order number ({order.order_number}) in your transfer note.</p>
            </div>
          )}

          <div className="divide-y divide-[#F1ECE3] border-y border-[#F1ECE3]">
            {items.map((item, idx) => (
              <div key={idx} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-[#0B1F3A]">{item.product_name}</p>
                  <p className="text-xs text-[#0B1F3A]/60">
                    Qty {item.quantity} · {[item.selected_color, item.selected_size].filter(Boolean).join(' · ')}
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
                <span>Discount ({order.coupon_code})</span>
                <span className="tabular-nums">− {formatPKR(order.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#0B1F3A]/70">
              <span>Delivery ({order.city})</span>
              <span className="tabular-nums">{order.shipping_cost === 0 ? 'Free' : formatPKR(order.shipping_cost)}</span>
            </div>
            <div className="flex justify-between font-semibold text-base text-[#0B1F3A] pt-2 border-t border-[#F1ECE3]">
              <span>Total Payable</span>
              <span className="tabular-nums">{formatPKR(order.total_amount)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={`/track-order?order=${encodeURIComponent(order.order_number)}&contact=${encodeURIComponent(order.customer_email)}`}
              className="px-6 py-3 bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#16325B]"
            >
              Track Order Status
            </Link>
            <button
              type="button"
              onClick={() => setShowInvoice(true)}
              className="inline-flex items-center gap-2 px-5 py-3 border border-[#0B1F3A] text-[#0B1F3A] text-sm font-medium hover:bg-[#F8F6F2] cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#C9A227]" />
              Print Invoice / Receipt
            </button>
            <Link
              to="/products"
              className="px-6 py-3 border border-[#E5E0D6] text-[#0B1F3A] text-sm font-medium hover:border-[#0B1F3A]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>

        {showInvoice && (
          <InvoiceModal
            order={invoiceOrder}
            storeSettings={settings}
            onClose={() => setShowInvoice(false)}
          />
        )}
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="font-sans text-3xl text-[#0B1F3A] mb-3">Your Bag Is Empty</h1>
        <p className="text-sm text-[#0B1F3A]/65 mb-6">Add fabrics to your shopping bag before checking out.</p>
        <Link to="/products" className="px-7 py-3 bg-[#0B1F3A] text-white text-sm font-medium">
          Explore Collections
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium mb-1">
          Secure Checkout
        </p>
        <h1 className="font-sans text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
          Delivery &amp; Payment
        </h1>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form */}
        <div className="lg:col-span-7 space-y-6">
          {formError && (
            <div className="p-4 bg-red-50 border border-red-200 text-sm text-red-800">{formError}</div>
          )}

          {/* Delivery Information */}
          <div className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-5">
            <h2 className="font-sans text-xl font-semibold text-[#0B1F3A] border-b border-[#F1ECE3] pb-3">
              1. Delivery Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Muhammad Ali Khan"
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Phone / WhatsApp *</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Email Address *</label>
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Complete Street Address *</label>
              <input
                type="text"
                required
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="House / Street / Block / Sector"
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">City *</label>
                <input
                  list="pk-cities"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
                <datalist id="pk-cities">
                  {PAKISTAN_CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Postal Code</label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="54000"
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-white border border-[#E5E0D6] p-6 space-y-4">
              <h2 className="font-sans text-xl text-[#0B1F3A] border-b border-[#EFECE6] pb-3">
                2. Payment Method
              </h2>
              <div className="space-y-2.5">
                <label
                  className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'cod' ? 'border-[#0B1F3A] bg-[#F8F6F2]' : 'border-[#E5E0D6]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-[#0B1F3A]"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 font-semibold text-sm text-[#0B1F3A]">
                      <Truck className="w-4 h-4 text-[#C9A227]" />
                      Cash on Delivery (COD)
                    </div>
                    <p className="text-xs text-[#0B1F3A]/65 mt-1">
                      Pay in cash at your doorstep anywhere in Pakistan upon receiving your TRS Textile parcel.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Coupon Code */}
          <div className="pt-4 border-t border-[#F1ECE3]">
            <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">
              Promotional Coupon Code
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-[#0B1F3A]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter code"
                  className="w-full pl-9 pr-3 py-2 border border-[#E5E0D6] text-sm uppercase"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleApplyCoupon()}
                className="px-4 py-2 bg-[#F8F6F2] border border-[#0B1F3A] text-xs font-semibold text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white transition-colors cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponError && <p className="text-xs text-red-700 mt-1.5">{couponError}</p>}
            {appliedCoupon && (
              <p className="text-xs text-[#166534] mt-1.5">
                Applied {appliedCoupon.code}: saving {formatPKR(appliedCoupon.discountAmount)}
              </p>
            )}
          </div>

          <div className="space-y-2 pt-4 border-t border-[#F1ECE3] text-sm">
            <div className="flex justify-between text-[#0B1F3A]/75">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPKR(cartSubtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#166534]">
                <span>Coupon Discount</span>
                <span className="tabular-nums">− {formatPKR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#0B1F3A]/75">
              <span>Delivery Charges</span>
              <span className="tabular-nums">{shippingCost === 0 ? 'Free' : formatPKR(shippingCost)}</span>
            </div>
            <div className="flex justify-between text-lg font-semibold text-[#0B1F3A] pt-3 border-t border-[#F1ECE3]">
              <span>Total</span>
              <span className="tabular-nums">{formatPKR(grandTotal)}</span>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5 space-y-6">
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 bg-[#0B1F3A] text-white text-sm font-semibold tracking-wide hover:bg-[#16325B] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting ? 'Confirming Order...' : `Place Order · ${formatPKR(grandTotal)}`}
          </button>

          <p className="text-[11px] text-[#0B1F3A]/55 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#C9A227]" />
            Secure checkout &amp; live stock availability
          </p>
        </aside>
      </form>
    </div>
  );
}
