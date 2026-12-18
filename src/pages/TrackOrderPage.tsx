import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Package, Truck, CheckCircle2, Clock } from 'lucide-react';
import { apiRequest, formatPKR } from '../api';
import type { OrderItem } from '../types';

interface TrackedOrder {
  order_number: string;
  order_status: string;
  payment_status: string;
  payment_method: string;
  tracking_number: string;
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
  const [contact, setContact] = useState(searchParams.get('contact') || '');
  const [result, setResult] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runLookup = async (ord: string, cont: string) => {
    if (!ord.trim() || !cont.trim()) {
      setError('Please enter both your order number and the email or phone used at checkout.');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const qs = new URLSearchParams({ orderNumber: ord.trim(), contact: cont.trim() });
      const data = await apiRequest<{ order: TrackedOrder }>(`/api/orders/track?${qs.toString()}`);
      setResult(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to locate order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const prefilledOrder = searchParams.get('order');
    const prefilledContact = searchParams.get('contact');
    if (prefilledOrder) setOrderNumber(prefilledOrder);
    if (prefilledContact) setContact(prefilledContact);
    if (prefilledOrder && prefilledContact) {
      void runLookup(prefilledOrder, prefilledContact);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(orderNumber, contact);
  };

  const activeStepIdx = result ? STEPS.indexOf(result.order_status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <div className="text-center max-w-xl mx-auto mb-10">
        <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium mb-1">
          Fulfillment Status
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0B1F3A] mb-2">
          Track Your TRS Order
        </h1>
        <p className="text-sm text-[#0B1F3A]/65">
          Enter your order number along with the email address or phone number used at checkout to verify and track your shipment.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E5E0D6] p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end mb-8"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">Order Number *</label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="TRS-2026-123456"
            className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm font-mono uppercase"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">Email or Phone *</label>
          <input
            type="text"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Email or phone used at checkout"
            className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#0B1F3A] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#16325B] cursor-pointer"
          >
            <Search className="w-4 h-4 text-[#C9A227]" />
            {loading ? 'Checking...' : 'Track'}
          </button>
        </div>
      </form>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-sm text-red-800 mb-6">{error}</div>
      )}

      {result && (
        <div className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1ECE3] pb-5">
            <div>
              <p className="text-xs text-[#0B1F3A]/55">Order Reference</p>
              <h2 className="font-mono text-xl font-semibold text-[#0B1F3A]">{result.order_number}</h2>
              <p className="text-xs text-[#0B1F3A]/60 mt-1">
                Tracking: <span className="font-mono">{result.tracking_number}</span> · Destination: {result.city}
              </p>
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
              <div key={i} className="py-3 flex justify-between text-sm">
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

          <div className="flex justify-between pt-3 border-t border-[#F1ECE3] text-base font-semibold">
            <span>Order Total</span>
            <span className="tabular-nums">{formatPKR(result.total_amount)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
