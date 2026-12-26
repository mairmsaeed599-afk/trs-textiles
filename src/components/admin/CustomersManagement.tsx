import React, { useEffect, useMemo, useState } from 'react';
import { Search, Download, Plus, X, Save, Eye, RefreshCw } from 'lucide-react';

export interface AdminCustomer {
  id: number | string;
  _id?: string;
  name: string;
  email?: string;
  phone?: string;
  city?: string;
  address?: string;
  role?: string;
  is_active?: boolean;
  created_at?: string;
  signed_in_at?: string;
  is_registered?: boolean;
  has_cod_order?: boolean;
  payment_methods?: string[];
  order_count?: number;
  total_orders?: number;
  total_spent?: number;
  last_order_date?: string;
  customer_type?: 'Registered' | 'Guest' | 'COD';
  notes?: string;
}

interface Props {
  token?: string;
  onCustomersChange?: (customers: AdminCustomer[]) => void;
}

const initials = (n: string) => {
  const p = String(n || '').trim().split(/\s+/).filter(Boolean);
  return p.length === 0 ? 'CU' : p.length === 1 ? p[0].slice(0, 2).toUpperCase() : (p[0][0] + p[p.length - 1][0]).toUpperCase();
};

export default function CustomersManagement({ token, onCustomersChange }: Props) {
  const [list, setList] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'Registered' | 'Guest' | 'COD'>('ALL');
  const [openAdd, setOpenAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', contact: '', city: '', address: '', customer_type: 'Guest' as 'Registered' | 'Guest' | 'COD', notes: '' });
  const [selected, setSelected] = useState<AdminCustomer | null>(null);

  const headers = useMemo(() => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    const t = token || localStorage.getItem('trs_admin_token') || localStorage.getItem('admin_token') || localStorage.getItem('token');
    if (t) h.Authorization = `Bearer ${t}`;
    return h;
  }, [token]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch('/api/admin/customers', { headers, credentials: 'include' });
      if (!r.ok) throw new Error(`Failed (${r.status})`);
      const d = await r.json();
      const raw: AdminCustomer[] = Array.isArray(d) ? d : Array.isArray(d.customers) ? d.customers : [];
      const rows = raw.map((c) => {
        const rawType = String(c.customer_type || '').toUpperCase();
        const isReg = Boolean(c.is_registered) || rawType === 'REGISTERED' || rawType === 'REGISTERD' || c.role === 'customer';
        const hasCod =
          Boolean(c.has_cod_order) ||
          rawType === 'COD' ||
          (Array.isArray(c.payment_methods) && c.payment_methods.some((m) => String(m).toLowerCase().includes('cod')));
        const normalizedType: AdminCustomer['customer_type'] =
          rawType === 'COD' ? 'COD' : isReg ? 'Registered' : 'Guest';
        return {
          ...c,
          is_registered: isReg,
          has_cod_order: hasCod,
          signed_in_at: c.signed_in_at || c.created_at,
          order_count: Number(c.order_count ?? c.total_orders ?? 0),
          total_spent: Number(c.total_spent ?? 0),
          customer_type: normalizedType,
        };
      });
      setList(rows);
      onCustomersChange?.(rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Load failed');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return list.filter((c) => {
      if (filter === 'Registered' && !c.is_registered && c.customer_type !== 'Registered') return false;
      if (filter === 'Guest' && (c.is_registered || c.customer_type === 'Registered')) return false;
      if (filter === 'COD' && !c.has_cod_order && c.customer_type !== 'COD') return false;
      if (!s) return true;
      return [c.name, c.email, c.phone, c.city].some((v) => String(v || '').toLowerCase().includes(s));
    });
  }, [list, q, filter]);

  function exportCsv() {
    const h = ['Name', 'Email', 'Phone', 'City', 'Type', 'Orders', 'Spent (PKR)'];
    const r = filtered.map((c) => [c.name, c.email || '', c.phone || '', c.city || '', c.customer_type || 'Guest', String(c.order_count ?? 0), String(c.total_spent ?? 0)]);
    const csv = [h, ...r].map((x) => x.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const u = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = u;
    a.download = 'trs-customers.csv';
    a.click();
    URL.revokeObjectURL(u);
  }

  async function saveCustomer(e: React.FormEvent) {
    e.preventDefault();
    setFormErr(null);
    if (!form.name.trim() || !form.contact.trim()) { setFormErr('Name and Email/Phone required.'); return; }
    setSaving(true);
    try {
      const r = await fetch('/api/admin/customers', { method: 'POST', headers, credentials: 'include', body: JSON.stringify(form) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `Save failed (${r.status})`);
      setOpenAdd(false);
      setForm({ name: '', contact: '', city: '', address: '', customer_type: 'Guest', notes: '' });
      await load();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#0B1F3A]">6. Customers</h1>
          <p className="text-sm text-slate-500">Synced with storefront logins, orders, and manual entries</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-[#0B1F3A]"><Download className="h-4 w-4" />Export CSV</button>
          <button type="button" onClick={() => { setFormErr(null); setOpenAdd(true); }} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-medium text-white"><Plus className="h-4 w-4 text-[#C9A227]" />Add Customer</button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E0D6] bg-[#F8F7F3] p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone, city..." className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm" />
        </div>
        <div className="flex gap-1.5">
          {(['ALL', 'Registered', 'Guest', 'COD'] as const).map((t) => (
            <button key={t} type="button" onClick={() => setFilter(t)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${filter === t ? 'bg-[#0B1F3A] text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>{t === 'ALL' ? 'All' : t}</button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={load} className="inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-xs font-medium"><RefreshCw className="h-3.5 w-3.5" />Retry</button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-[#E5E0D6] bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#E5E0D6] bg-[#F8F7F3] text-xs uppercase text-[#0B1F3A]">
              <th className="px-4 py-3">Name</th><th className="px-4 py-3">Email / Phone</th><th className="px-4 py-3">Badge</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Spent (PKR)</th><th className="px-4 py-3 text-right">History</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No customers found.</td></tr>
            ) : filtered.map((c) => (
              <tr key={String(c._id ?? c.id)} className="hover:bg-[#F8F7F3]/70">
                <td className="px-4 py-3"><div className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-[#0B1F3A]">{initials(c.name)}</span><div><div className="font-medium text-[#0B1F3A]">{c.name}</div><div className="text-xs text-slate-500">{c.city || ''}</div></div></div></td>
                <td className="px-4 py-3 text-xs"><div>{c.email || '—'}</div><div className="text-slate-500">{c.phone || ''}</div></td>
                <td className="px-4 py-3"><div className="flex flex-wrap gap-1"><span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-[#0B1F3A]">{c.is_registered ? 'Registered' : 'Guest'}</span>{c.has_cod_order && <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">COD</span>}</div></td>
                <td className="px-4 py-3 font-medium">{c.order_count ?? 0}</td>
                <td className="px-4 py-3 font-medium">PKR {(c.total_spent ?? 0).toLocaleString()}</td>
                <td className="px-4 py-3 text-right"><button type="button" onClick={() => setSelected(c)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#0B1F3A]"><Eye className="h-3.5 w-3.5" />View</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {openAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="absolute inset-y-0 left-0 w-1.5 bg-[#C9A227]" />
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-[#0B1F3A]">Add Customer</h2>
              <button type="button" onClick={() => setOpenAdd(false)}><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={saveCustomer} className="space-y-3 px-6 py-5 text-sm">
              {formErr && <div className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">{formErr}</div>}
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full Name *" className="w-full rounded-lg border px-3 py-2" />
              <input required value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} placeholder="Email / Phone *" className="w-full rounded-lg border px-3 py-2" />
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" className="w-full rounded-lg border px-3 py-2" />
              <textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Delivery Address" className="w-full rounded-lg border px-3 py-2" />
              <div className="flex gap-2">
                {(['Registered', 'Guest', 'COD'] as const).map((t) => (
                  <button key={t} type="button" onClick={() => setForm({ ...form, customer_type: t })} className={`rounded-lg border px-3.5 py-1.5 text-xs ${form.customer_type === t ? 'bg-[#0B1F3A] text-white' : 'bg-white text-[#0B1F3A]'}`}>{t}</button>
                ))}
              </div>
              <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Internal Notes" className="w-full rounded-lg border px-3 py-2" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpenAdd(false)} className="rounded-lg border px-4 py-2">Cancel</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-5 py-2 text-white"><Save className="h-4 w-4 text-[#C9A227]" />{saving ? 'Saving...' : 'Save Customer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div><h3 className="font-semibold text-[#0B1F3A]">{selected.name}</h3><p className="text-xs text-slate-500">{selected.email || selected.phone}</p></div>
              <button type="button" onClick={() => setSelected(null)}><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-2 p-5 text-sm">
              <div>City: {selected.city || '—'}</div>
              <div>Address: {selected.address || '—'}</div>
              <div>Orders: {selected.order_count ?? 0}</div>
              <div>Total Spent: PKR {(selected.total_spent ?? 0).toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
