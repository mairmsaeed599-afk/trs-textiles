import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Download,
  Eye,
  X,
  RefreshCw,
  CheckCircle2,
  Truck,
  Package,
  AlertCircle,
} from 'lucide-react';

export interface OrderItem {
  product_id?: number | string;
  name?: string;
  title?: string;
  sku?: string;
  quantity?: number;
  price?: number;
  unit_price?: number;
  total?: number;
}

export interface AdminOrder {
  id: number | string;
  _id?: string;
  order_number?: string;
  orderNumber?: string;
  user_id?: number | string | null;
  customer_name?: string;
  customerName?: string;
  customer_email?: string;
  customerEmail?: string;
  customer_phone?: string;
  shipping_address?: string;
  address?: string;
  city?: string;
  payment_method?: string;
  payment_status?: string;
  order_status?: string;
  status?: string;  total_amount?: number;
  totalAmount?: number;
  items?: OrderItem[];
  items_count?: number;
  receipt_url?: string;
  created_at?: string;
}

const STATUS_TABS = [
  'all',
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
] as const;

const STATUS_BADGES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
  processing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  shipped: 'bg-purple-50 text-purple-700 border-purple-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const PAYMENT_BADGES: Record<string, string> = {
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  refunded: 'bg-slate-100 text-slate-700 border-slate-200',
};

function getAuthHeaders(): HeadersInit {
  const token =
    localStorage.getItem('token') ||
    localStorage.getItem('trs_token') ||
    localStorage.getItem('admin_token') || localStorage.getItem('trs_admin_token') ||
    '';
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function getOrderId(order: AdminOrder): string {
  return String(order.id ?? order._id ?? '');
}

function getOrderNumber(order: AdminOrder): string {
  return order.order_number || order.orderNumber || `TRS-${getOrderId(order)}`;
}

function getCustomerName(order: AdminOrder): string {
  return order.customer_name || order.customerName || 'Guest Customer';
}

function getOrderStatus(order: AdminOrder): string {
  return String(order.order_status || order.status || 'pending').toLowerCase();
}

function getTotalAmount(order: AdminOrder): number {
  return Number(order.total_amount ?? order.totalAmount ?? 0);
}

export default function OrdersManagement() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [bulkDeletingOrders, setBulkDeletingOrders] = useState(false);

  const toggleOrderSelectAll = (ids: string[]) => {
    setSelectedOrderIds((prev) =>
      ids.length > 0 && ids.every((id) => prev.includes(id)) ? [] : ids
    );
  };

  const toggleOrderRow = (id: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkDeleteOrder = async (ids: string[]) => {
    if (!ids.length || bulkDeletingOrders) return;
    if (!confirm(`Delete ${ids.length} selected orders?`)) return;
    setBulkDeletingOrders(true);
    try {
      const results = await Promise.allSettled(
        ids.map(async (id) => {
          const res = await fetch(`/api/admin/orders/${id}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: getAuthHeaders(),
          });
          const raw = await res.text();
          let data: { error?: string } = {};
          if (raw) {
            try { data = JSON.parse(raw); } catch { data = {}; }
          }
          if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
          return id;
        })
      );
      const ok = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results
        .map((r, i) => (r.status === 'rejected' ? ids[i] : null))
        .filter((x): x is string => Boolean(x));
      setSelectedOrderIds(failed);
      await fetchOrders();
      alert(failed.length === 0 ? `Deleted ${ok} orders.` : `Deleted ${ok} orders, ${failed.length} failed.`);
    } finally {
      setBulkDeletingOrders(false);
    }
  };

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [segmentFilter, setSegmentFilter] = useState<'all' | 'registered' | 'guest' | 'cod'>('all');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  const [editStatus, setEditStatus] = useState('pending');
  const [editPayment, setEditPayment] = useState('pending');  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/orders', { headers: getAuthHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load orders');
      const list = Array.isArray(data) ? data : Array.isArray(data?.orders) ? data.orders : [];
      setOrders(list);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to fetch orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchOrders();
  }, []);

  const openOrder = (order: AdminOrder) => {
    setSelectedOrder(order);
    setEditStatus(getOrderStatus(order));
    setEditPayment(String(order.payment_status || 'pending').toLowerCase());  };

  const updateOrder = async (
    orderId: string,
    payload: { order_status?: string; payment_status?: string }
  ) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Update failed');
      const updated: AdminOrder = data.order || { id: orderId, ...payload };
      setOrders((prev) =>
        prev.map((o) => (getOrderId(o) === orderId ? { ...o, ...updated } : o))
      );
      if (selectedOrder && getOrderId(selectedOrder) === orderId) {
        setSelectedOrder({ ...selectedOrder, ...updated });
      }
      showToast('Order updated successfully');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not update order');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    const qs = statusFilter !== 'all' ? `?status=${encodeURIComponent(statusFilter)}` : '';
    try {
      const res = await fetch(`/api/admin/orders/export${qs}`, {
credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trs-orders-${statusFilter}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not export CSV');
    }
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const st = getOrderStatus(o);
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (segmentFilter !== 'all') {
        const pm = String(o.payment_method || '').trim().toLowerCase();
        const isCod = pm === 'cod' || pm === 'cash_on_delivery' || pm === 'cash on delivery' || pm.includes('cod');
        const isRegistered = Boolean(o.user_id);
        if (segmentFilter === 'cod' && !isCod) return false;
        if (segmentFilter === 'registered' && !isRegistered) return false;
        if (segmentFilter === 'guest' && isRegistered) return false;
      }
      if (!q) return true;
      const hay = [
        getOrderNumber(o),
        getOrderId(o),
        getCustomerName(o),
        o.customer_email || o.customerEmail,
        o.customer_phone,
        o.city,      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [orders, search, statusFilter, segmentFilter]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length };
    for (const o of orders) {
      const st = getOrderStatus(o);
      map[st] = (map[st] || 0) + 1;
    }
    return map;
  }, [orders]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0A1F3A]">Orders</h1>
          <p className="text-sm text-slate-500">
            Manage customer orders, payment status, and CSV exports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchOrders()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1F3A] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#132f55]"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            {error}
          </span>
          <button type="button" onClick={() => void fetchOrders()} className="underline">
            Retry
          </button>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, customer, phone, city..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#0A1F3A]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition ${
                    active
                      ? 'bg-[#0A1F3A] text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab} ({counts[tab] || 0})
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'All Orders'],
                ['registered', 'Registered'],
                ['guest', 'Guest'],
                ['cod', 'COD'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSegmentFilter(key)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  segmentFilter === key
                    ? 'bg-emerald-700 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          {selectedOrderIds.length > 0 && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2.5">
          <span className="text-sm font-medium text-red-900">{selectedOrderIds.length} orders selected</span>
          <button type="button" disabled={bulkDeletingOrders} onClick={() => void handleBulkDeleteOrder(selectedOrderIds)} className="rounded-lg bg-red-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
            {bulkDeletingOrders ? 'Deleting...' : `Delete Selected (${selectedOrderIds.length})`}
          </button>
        </div>
      )}
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-3 w-10"><input type="checkbox" checked={filteredOrders.length > 0 && filteredOrders.every((item) => selectedOrderIds.includes(String(getOrderId(item))))} onChange={() => toggleOrderSelectAll(filteredOrders.map((item) => String(getOrderId(item))))} aria-label="Select all orders" /></th>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer Name</th>
                <th className="px-4 py-3">Badges</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-500">
                    Loading orders...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-500">
                    No orders found for the current filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const id = getOrderId(order);
                  const isRegistered = Boolean(order.user_id);
                  const st = getOrderStatus(order);
                  const pay = String(order.payment_status || 'pending').toLowerCase();
                  const itemsCount = Array.isArray(order.items)
                    ? order.items.reduce((s, it) => s + Number(it.quantity || 1), 0)
                    : Number(order.items_count || 0);
                  const dateLabel = order.created_at
                    ? new Date(order.created_at).toLocaleDateString('en-PK', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })
                    : '—';

                  return (
                    <tr key={id || getOrderNumber(order)} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={selectedOrderIds.includes(String(id))} onChange={() => toggleOrderRow(String(id))} aria-label="Select order" /></td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#0A1F3A]">
                        {getOrderNumber(order)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{dateLabel}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{getCustomerName(order)}</div>
                        <div className="text-xs text-slate-500">
                          {order.customer_phone || order.customer_email || order.customerEmail || ''}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            isRegistered
                              ? 'border-blue-200 bg-blue-50 text-blue-700'
                              : 'border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {isRegistered ? 'Registered' : 'Guest'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {order.city || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        {itemsCount || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                        Rs. {getTotalAmount(order).toLocaleString()}
                        <div className="mt-0.5">
                          <span
                            className={`inline-flex rounded border px-1.5 py-0 text-[10px] font-medium capitalize ${
                              PAYMENT_BADGES[pay] || PAYMENT_BADGES.pending
                            }`}
                          >
                            {pay}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <select
                          value={st}
                          disabled={saving}
                          onChange={(e) =>
                            void updateOrder(id, { order_status: e.target.value })
                          }
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize outline-none ${
                            STATUS_BADGES[st] || STATUS_BADGES.pending
                          }`}
                        >
                          {STATUS_TABS.filter((t) => t !== 'all').map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openOrder(order)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#0A1F3A]">
                  {getOrderNumber(selectedOrder)}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedOrder.created_at
                    ? new Date(selectedOrder.created_at).toLocaleString('en-PK')
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">
                    {getCustomerName(selectedOrder)}
                  </span>
                  <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs">
                    {selectedOrder.user_id ? 'Registered' : 'Guest'}
                  </span>
                </div>
                {(selectedOrder.customer_email || selectedOrder.customerEmail) && (
                  <p className="text-slate-600">
                    {selectedOrder.customer_email || selectedOrder.customerEmail}
                  </p>
                )}
                {selectedOrder.customer_phone && (
                  <p className="text-slate-600">{selectedOrder.customer_phone}</p>
                )}
                <p className="text-slate-600">
                  {[selectedOrder.shipping_address || selectedOrder.address, selectedOrder.city]
                    .filter(Boolean)
                    .join(', ') || 'No address provided'}
                </p>
              </div>

              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  <Package className="h-4 w-4 text-[#0A1F3A]" />
                  Order Items
                </h3>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {Array.isArray(selectedOrder.items) && selectedOrder.items.length > 0 ? (
                    selectedOrder.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between px-3 py-2.5 text-sm">
                        <div>
                          <div className="font-medium text-slate-800">
                            {item.name || item.title || `Item #${idx + 1}`}
                          </div>
                          <div className="text-xs text-slate-500">
                            Qty: {item.quantity || 1} {item.sku ? `• SKU: ${item.sku}` : ''}
                          </div>
                        </div>
                        <div className="font-semibold text-slate-900">
                          Rs.{' '}
                          {Number(
                            item.total ??
                              Number(item.price || item.unit_price || 0) * Number(item.quantity || 1)
                          ).toLocaleString()}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="px-3 py-3 text-sm text-slate-500">
                      Item breakdown not stored on this order.
                    </div>
                  )}
                  <div className="flex items-center justify-between bg-slate-50 px-3 py-2.5 text-sm font-bold text-[#0A1F3A]">
                    <span>Total Amount</span>
                    <span>Rs. {getTotalAmount(selectedOrder).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-slate-200 p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  <Truck className="h-4 w-4 text-[#0A1F3A]" />
                  Fulfillment & Status
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Order Status
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm capitalize outline-none focus:border-[#0A1F3A]"
                    >
                      {STATUS_TABS.filter((t) => t !== 'all').map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Payment Status
                    </label>
                    <select
                      value={editPayment}
                      onChange={(e) => setEditPayment(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm capitalize outline-none focus:border-[#0A1F3A]"
                    >
                      {['pending', 'paid', 'failed', 'refunded'].map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void updateOrder(getOrderId(selectedOrder), {
                    order_status: editStatus,
                    payment_status: editPayment,                  })
                }
                className="rounded-lg bg-[#0A1F3A] px-4 py-2 text-sm font-medium text-white hover:bg-[#132f55] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}