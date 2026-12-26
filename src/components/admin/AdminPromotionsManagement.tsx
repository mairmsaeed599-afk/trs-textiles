import React, { useEffect, useState } from 'react';
import { Tag, Plus, Trash2, Pencil, CheckCircle2, AlertCircle, X } from 'lucide-react';

export type OfferType = 'promotion' | 'sale' | 'deal';

export interface CouponPromo {
  _id?: string;
  id?: number | string;
  code: string;
  offer_type?: OfferType;
  badge_text?: string;
  description?: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount?: number;
  max_uses?: number;
  starts_at?: string;
  expires_at?: string;
  is_active: boolean;
}

function authHeaders(): HeadersInit {
  const token =
    typeof localStorage !== 'undefined'
      ? localStorage.getItem('trs_admin_token') ||
        localStorage.getItem('admin_token') ||
        localStorage.getItem('token') ||
        ''
      : '';
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

const emptyDraft = (): CouponPromo => ({
  code: '',
  offer_type: 'promotion',
  badge_text: '',
  description: '',
  discount_type: 'percentage',
  discount_value: 15,
  min_order_amount: 0,
  max_uses: 500,
  starts_at: '',
  expires_at: '',
  is_active: true,
});

export default function AdminPromotionsManagement() {
  const [items, setItems] = useState<CouponPromo[]>([]);
  const [filterType, setFilterType] = useState<'all' | OfferType>('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [draft, setDraft] = useState<CouponPromo>(emptyDraft);

  const loadPromos = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/promotions', {
        credentials: 'include',
        headers: authHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.promotions)) setItems(data.promotions);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPromos();
  }, []);

  const promoKey = (promo: CouponPromo) => String(promo._id || promo.id || '');

  const startEdit = (promo: CouponPromo) => {
    setEditingId(promoKey(promo));
    setBanner(null);
    setDraft({
      code: promo.code || '',
      offer_type: promo.offer_type || 'promotion',
      badge_text: promo.badge_text || '',
      description: promo.description || '',
      discount_type: promo.discount_type || 'percentage',
      discount_value: Number(promo.discount_value || 0),
      min_order_amount: Number(promo.min_order_amount || 0),
      max_uses: Number(promo.max_uses || 500),
      starts_at: promo.starts_at ? String(promo.starts_at).slice(0, 10) : '',
      expires_at: promo.expires_at ? String(promo.expires_at).slice(0, 10) : '',
      is_active: Boolean(promo.is_active),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(emptyDraft());
  };

  const submitPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const url = editingId ? `/api/admin/promotions/${editingId}` : '/api/admin/promotions';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({ ...draft, code: draft.code.trim().toUpperCase() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to save promotion');
      setBanner({
        type: 'ok',
        text: editingId ? 'Promotion updated.' : 'Promotion saved to MongoDB.',
      });
      cancelEdit();
      await loadPromos();
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Could not save promotion.' });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (promo: CouponPromo) => {
    const id = promoKey(promo);
    if (!id) return;
    setBanner(null);
    const res = await fetch(`/api/admin/promotions/${id}`, {
      method: 'PUT',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify({ is_active: !promo.is_active }),
    });
    if (res.ok) {
      setBanner({ type: 'ok', text: 'Status updated.' });
      await loadPromos();
    }
  };

  const deletePromo = async (promo: CouponPromo) => {
    const id = promoKey(promo);
    if (!id) return;
    setBanner(null);
    const res = await fetch(`/api/admin/promotions/${id}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: authHeaders(),
    });
    if (res.ok) {
      if (editingId === id) cancelEdit();
      setBanner({ type: 'ok', text: 'Promotion deleted.' });
      await loadPromos();
    }
  };

  const visibleItems =
    filterType === 'all'
      ? items
      : items.filter((item) => (item.offer_type || 'promotion') === filterType);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="border-l-4 border-[#B9A05B] pl-3 text-xl font-bold text-[#0A1F3A]">
            Promotions, Sales &amp; Deals
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Manage promo codes, seasonal sales, and bundle deals in MongoDB.
          </p>
        </div>
        <div className="flex gap-1.5">
          {(['all', 'promotion', 'sale', 'deal'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={
                filterType === t
                  ? 'rounded-lg bg-[#0A1F3A] px-3 py-1.5 text-xs font-semibold capitalize text-white'
                  : 'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold capitalize text-slate-600'
              }
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div
          className={
            banner.type === 'ok'
              ? 'flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800'
              : 'flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800'
          }
        >
          {banner.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{banner.text}</span>
        </div>
      )}

      <form onSubmit={submitPromo} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-6">
        <input
          required
          placeholder="Code (e.g. TRS15)"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase"
          value={draft.code}
          onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
        />
        <select
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={draft.offer_type || 'promotion'}
          onChange={(e) => setDraft({ ...draft, offer_type: e.target.value as OfferType })}
        >
          <option value="promotion">Promotion</option>
          <option value="sale">Sale</option>
          <option value="deal">Deal</option>
        </select>
        <input
          placeholder="Description"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm md:col-span-2"
          value={draft.description || ''}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        />
        <select
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={draft.discount_type}
          onChange={(e) => setDraft({ ...draft, discount_type: e.target.value as 'percentage' | 'fixed' })}
        >
          <option value="percentage">Percentage (%)</option>
          <option value="fixed">Fixed (PKR)</option>
        </select>
        <input
          type="number"
          required
          min={1}
          placeholder="Value"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={draft.discount_value}
          onChange={(e) => setDraft({ ...draft, discount_value: Number(e.target.value) || 0 })}
        />
        <input
          type="number"
          min={0}
          placeholder="Min Order (PKR)"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={draft.min_order_amount ?? 0}
          onChange={(e) => setDraft({ ...draft, min_order_amount: Number(e.target.value) || 0 })}
        />
        <input
          type="date"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={draft.starts_at || ''}
          onChange={(e) => setDraft({ ...draft, starts_at: e.target.value })}
        />
        <input
          type="date"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={draft.expires_at || ''}
          onChange={(e) => setDraft({ ...draft, expires_at: e.target.value })}
        />
        <input
          placeholder="Badge (e.g. Bundle)"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          value={draft.badge_text || ''}
          onChange={(e) => setDraft({ ...draft, badge_text: e.target.value })}
        />
        <div className="flex gap-2 md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0A1F3A] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Saving...' : editingId ? 'Update Offer' : 'Add Offer'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <X className="h-4 w-4" /> Cancel
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
      ) : visibleItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Tag className="mx-auto mb-2 h-6 w-6 text-[#B9A05B]" />
          <p className="text-sm font-semibold text-slate-800">No offers found</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleItems.map((promo) => (
                <tr key={promoKey(promo) || promo.code}>
                  <td className="px-4 py-3 font-semibold text-[#0A1F3A]">{promo.code}</td>
                  <td className="px-4 py-3 capitalize text-slate-700">{promo.offer_type || 'promotion'}</td>
                  <td className="px-4 py-3 text-slate-600">{promo.description || '-'}</td>
                  <td className="px-4 py-3">
                    {promo.discount_type === 'fixed' ? `PKR ${promo.discount_value}` : `${promo.discount_value}%`}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(promo)}
                      className={
                        promo.is_active
                          ? 'rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800'
                          : 'rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600'
                      }
                    >
                      {promo.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(promo)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePromo(promo)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
