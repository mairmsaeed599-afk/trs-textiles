import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Package, Truck, CheckCircle2, Clock } from 'lucide-react';
import { apiRequest, formatPKR } from '../api';
import type { OrderItem } from '../types';

interface TrackedOrder {
  order_number: string;
  order_status: string;
  payment_status: string;
  payment_method: string;
  city: string;
  subtotal: number;
  discount_amount: number;
  shipping_cost: number;
  total_amount: number;
  created_at: string;
  items: OrderItem[];
}

const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [result, setResult] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runLookup = async (ord: string) => {
    const cleanOrder = ord.trim().toUpperCase();
    if (!cleanOrder) {
      setError('Please enter your Order Number.');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const qs = new URLSearchParams({ orderNumber: cleanOrder });
      const data = await apiRequest<{ order: TrackedOrder }>(`/api/orders/track?${qs.toString()}`);
      setResult(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to locate order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const prefilledOrder = searchParams.get('order') || '';
    if (prefilledOrder) {
      setOrderNumber(prefilledOrder);
      void runLookup(prefilledOrder);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(orderNumber);
  };

  const activeStepIdx = result ? STEPS.indexOf(result.order_status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <h1 className="text-center font-serif text-2xl sm:text-3xl font-semibold uppercase tracking-[0.2em] text-[#0B1F3A] mb-10 sm:mb-12">
        Check Your Order Status
      </h1>

      <form
        onSubmit={handleSubmit}
        className="bg-[#F8F6F2] border border-[#E5E0D6] px-6 sm:px-14 py-9 sm:py-11 mb-10"
      >
        <div className="max-w-xl mx-auto">
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Order Number (e.g. TRS-2026-123456)"
            className="w-full h-12 px-4 bg-white text-sm text-[#0B1F3A] placeholder:text-[#0B1F3A]/45 border border-[#E5E0D6] focus:border-[#0B1F3A] focus:outline-none"
          />
        </div>

        <div className="flex justify-center mt-8">
          <button
            type="submit"
            disabled={loading}
            className="w-56 h-12 bg-[#0B1F3A] text-white text-sm font-medium tracking-wide hover:bg-[#16325B] transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Checking...' : 'Check Status'}
          </button>
        </div>
      </form>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-sm text-red-800 mb-6 text-center">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1ECE3] pb-5">
            <div>
              <p className="text-xs text-[#0B1F3A]/55">Order Reference</p>
              <h2 className="font-mono text-xl font-semibold text-[#0B1F3A]">{result.order_number}</h2>
              <p className="text-xs text-[#0B1F3A]/60 mt-1">Destination: {result.city}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#0B1F3A]/55">Current Status</p>
              <p className="font-serif text-lg font-semibold text-[#A68218] capitalize">
                {result.order_status}
              </p>
              <p className="text-xs text-[#0B1F3A]/60 capitalize">
                Payment: {result.payment_status} ({result.payment_method.replace(/_/g, ' ')})
              </p>
            </div>
          </div>

          {result.order_status !== 'cancelled' ? (
            <div className="grid grid-cols-5 gap-2 pt-2">
              {STEPS.map((step, i) => {
                const done = i <= activeStepIdx;
                return (
                  <div key={step} className="text-center">
                    <div
                      className={`w-9 h-9 mx-auto flex items-center justify-center border mb-2 ${
                        done
                          ? 'bg-[#0B1F3A] text-[#C9A227] border-[#0B1F3A]'
                          : 'bg-[#F8F6F2] text-[#0B1F3A]/35 border-[#E5E0D6]'
                      }`}
                    >
                      {i === 0 ? (
                        <Clock className="w-4 h-4" />
                      ) : i === 3 ? (
                        <Truck className="w-4 h-4" />
                      ) : i === 4 ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Package className="w-4 h-4" />
                      )}
                    </div>
                    <span
                      className={`text-[11px] capitalize font-medium ${
                        done ? 'text-[#0B1F3A]' : 'text-[#0B1F3A]/45'
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="p-4 bg-red-50 text-red-800 text-sm">This order was cancelled.</p>
          )}

          <div className="divide-y divide-[#F1ECE3] border-t border-[#F1ECE3]">
            {result.items.map((item, i) => (
              <div key={i} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  {(item as any).image_url && (
                    <img
                      src={(item as any).image_url}
                      alt={item.product_name}
                      className="w-12 h-16 object-cover object-top border border-[#E5E0D6] shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium text-[#0B1F3A] truncate">{item.product_name}</p>
                    <p className="text-xs text-[#0B1F3A]/60">
                      Qty {item.quantity}
                      {[item.sku, item.selected_color, item.selected_size].filter(Boolean).length > 0 &&
                        ` ? ${[item.sku, item.selected_color, item.selected_size].filter(Boolean).join(' ? ')}`}
                    </p>
                  </div>
                </div>
                <div className="text-right space-y-1 shrink-0">
                  <span className="block font-semibold tabular-nums">{formatPKR(item.line_total)}</span>
                  {result.order_status === 'delivered' && (
                    <Link
                      to={`/products/${encodeURIComponent(item.product_name)}?orderId=${encodeURIComponent(result.order_number)}#reviews`}
                      className="inline-block rounded-md border border-[#0B1F3A] px-2.5 py-1 text-xs font-medium text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white transition"
                    >
                      Leave a Review
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between pt-3 border-t border-[#F1ECE3] text-base font-semibold text-[#0B1F3A]">
            <span>Order Total</span>
            <span className="tabular-nums">{formatPKR(result.total_amount)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
