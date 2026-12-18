import { X, Printer } from 'lucide-react';
import { formatPKR } from '../api';
import type { Order } from '../types';

const LOGO_URL = '/assets/aistudio/TRS_Textiles_Premium_Fabric_Logo_02e5639d.png';

interface InvoiceModalProps {
  order: Order;
  storeSettings?: Record<string, string>;
  onClose: () => void;
}

export function InvoiceModal({ order, storeSettings = {}, onClose }: InvoiceModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-[#0B1F3A]/60 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
      <div className="bg-white border border-[#E5E0D6] w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl print:max-h-none print:shadow-none print:border-0">
        {/* Action Header (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E0D6] bg-[#F8F6F2] print:hidden">
          <h2 className="font-serif text-lg font-semibold text-[#0B1F3A]">
            Order Invoice &amp; Packing Slip
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#16325B] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#C9A227]" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-2 text-[#0B1F3A]/70 hover:text-[#0B1F3A] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Content */}
        <div className="p-6 sm:p-10 space-y-6 text-[#0B1F3A]">
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[#E5E0D6] pb-6">
            <div className="flex items-center gap-3">
              <img src={LOGO_URL} alt="TRS TEXTILES" className="w-12 h-12 object-contain" />
              <div>
                <h1 className="font-serif text-2xl font-bold tracking-wide">
                  {storeSettings.store_name || 'TRS TEXTILES'}
                </h1>
                <p className="text-xs text-[#A68218] uppercase tracking-wider">
                  {storeSettings.tagline || 'Premium Unstitched Fabrics & Apparel'}
                </p>
                <p className="text-xs text-[#0B1F3A]/65 mt-1">
                  {storeSettings.whatsapp_number || storeSettings.support_phone || '0341-4805407'} · {storeSettings.support_email || 'trstextileofficial@gmail.com'}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right text-xs space-y-1">
              <p className="uppercase tracking-widest text-[#A68218] font-semibold">Invoice / Slip</p>
              <p className="font-mono text-base font-bold text-[#0B1F3A]">{order.order_number}</p>
              <p className="text-[#0B1F3A]/65">
                Date:{' '}
                {new Date(order.created_at).toLocaleDateString('en-PK', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
              {order.tracking_number && (
                <p className="font-mono text-[#0B1F3A]/80">Tracking: {order.tracking_number}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs sm:text-sm bg-[#F8F6F2] p-5">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-wider text-[#0B1F3A]/55 font-semibold">
                Ship To
              </p>
              <p className="font-semibold text-[#0B1F3A]">{order.customer_name}</p>
              <p className="text-[#0B1F3A]/80">{order.shipping_address}</p>
              <p className="text-[#0B1F3A]/80">
                {order.city} {order.postal_code}
              </p>
              <p className="text-[#0B1F3A]/80">Phone: {order.customer_phone}</p>
              <p className="text-[#0B1F3A]/65">{order.customer_email}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-wider text-[#0B1F3A]/55 font-semibold">
                Payment &amp; Status
              </p>
              <p>
                Method:{' '}
                <strong className="capitalize">{order.payment_method.replace(/_/g, ' ')}</strong>
              </p>
              <p>
                Payment Status: <strong className="capitalize">{order.payment_status}</strong>
              </p>
              <p>
                Order Status: <strong className="capitalize">{order.order_status}</strong>
              </p>
              {order.payment_reference && (
                <p>
                  Transaction Ref: <strong className="font-mono">{order.payment_reference}</strong>
                </p>
              )}
              {order.notes && <p className="text-xs text-[#0B1F3A]/70 pt-1">Note: {order.notes}</p>}
            </div>
          </div>

          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-[#0B1F3A] text-xs uppercase text-[#0B1F3A]/70">
                <th className="py-2.5 pr-3">Item / Details</th>
                <th className="py-2.5 px-3 text-center">Qty</th>
                <th className="py-2.5 px-3 text-right">Unit Price</th>
                <th className="py-2.5 pl-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECE3]">
              {(order.items || []).map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3 pr-3">
                    <p className="font-medium text-[#0B1F3A]">{item.product_name}</p>
                    <p className="text-xs text-[#0B1F3A]/60">
                      SKU: {item.sku}{' '}
                      {[item.selected_color, item.selected_size].filter(Boolean).length > 0 &&
                        `· ${[item.selected_color, item.selected_size].filter(Boolean).join(' · ')}`}
                    </p>
                  </td>
                  <td className="py-3 px-3 text-center tabular-nums">{item.quantity}</td>
                  <td className="py-3 px-3 text-right tabular-nums">{formatPKR(item.unit_price)}</td>
                  <td className="py-3 pl-3 text-right font-semibold tabular-nums">
                    {formatPKR(item.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-full sm:w-72 space-y-2 text-sm border-t border-[#E5E0D6] pt-4">
              <div className="flex justify-between text-[#0B1F3A]/75">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPKR(order.subtotal)}</span>
              </div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-[#166534]">
                  <span>Discount ({order.coupon_code})</span>
                  <span className="tabular-nums">− {formatPKR(order.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#0B1F3A]/75">
                <span>Delivery Charges</span>
                <span className="tabular-nums">
                  {order.shipping_cost === 0 ? 'Free' : formatPKR(order.shipping_cost)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#0B1F3A] pt-2 border-t border-[#0B1F3A]">
                <span>Total Payable</span>
                <span className="tabular-nums">{formatPKR(order.total_amount)}</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#0B1F3A]/55 text-center pt-4 border-t border-[#F1ECE3]">
            Thank you for choosing {storeSettings.store_name || 'TRS TEXTILES'}. Unstitched fabrics may be exchanged within 7 days in original uncut packaging.
          </p>
        </div>
      </div>
    </div>
  );
}
