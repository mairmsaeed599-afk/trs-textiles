import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, Eye, EyeOff, RefreshCw } from 'lucide-react';
import type { Banner } from '../../types';

const emptyDraft = {
  title: '',
  subtitle: '',
  badge_text: '',
  cta_text: 'Shop Now',
  cta_link: '/products',
  image_url: '',
  mobile_image_url: '',
  sort_order: 1,
  show_title: true,
  is_active: true,
};

export default function AdminBannersManagement() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadBanners = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/banners', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load banners');
      setBanners(Array.isArray(data.banners) ? data.banners : []);
    } catch (e: any) {
      setMsg({ type: 'err', text: e?.message || 'Could not load banners.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBanners();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setDraft({ ...emptyDraft, sort_order: banners.length + 1 });
  };

  const startEdit = (b: Banner) => {
    setEditingId(b.id);
    setMsg(null);
    setDraft({
      title: b.title || '',
      subtitle: b.subtitle || '',
      badge_text: b.badge_text || '',
      cta_text: b.cta_text || 'Shop Now',
      cta_link: b.cta_link || '/products',
      image_url: b.image_url || '',
      mobile_image_url: (b as Banner & { mobile_image_url?: string | null }).mobile_image_url || '',
      sort_order: Number(b.sort_order || 1),
      show_title: (b as Banner & { show_title?: boolean }).show_title === undefined ? true : Boolean((b as Banner & { show_title?: boolean }).show_title),
      is_active: Boolean(b.is_active),
    });
  };

  const handleUpload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed');
      setDraft((prev) => ({ ...prev, image_url: data.url }));
      setMsg({ type: 'ok', text: 'Banner image uploaded.' });
    } catch (e: any) {
      setMsg({ type: 'err', text: e?.message || 'Image upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const url = editingId ? `/api/admin/banners/${editingId}` : '/api/admin/banners';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save banner');
      setMsg({ type: 'ok', text: editingId ? 'Banner updated.' : 'Banner created.' });
      resetForm();
      await loadBanners();
    } catch (err: any) {
      setMsg({ type: 'err', text: err?.message || 'Could not save banner.' });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (b: Banner) => {
    setMsg(null);
    const res = await fetch(`/api/admin/banners/${b.id}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...b, is_active: !b.is_active }),
    });
    if (res.ok) {
      setMsg({ type: 'ok', text: 'Banner status updated.' });
      await loadBanners();
    }
  };

  const removeBanner = async (id: number) => {
    setMsg(null);
    const res = await fetch(`/api/admin/banners/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      if (editingId === id) resetForm();
      setMsg({ type: 'ok', text: 'Banner deleted.' });
      await loadBanners();
    }
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            msg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {msg.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-[#E5E0D6] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-[#0B1F3A]">
            {editingId ? `Edit Banner #${editingId}` : 'Add Hero Banner'}
          </h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs underline text-[#0B1F3A]/70">
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            placeholder="Title (e.g. Winter Sale)"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className="border border-[#E5E0D6] px-3 py-2 text-sm"
          />
                    <label className="flex items-center gap-2 text-xs text-[#0B1F3A] border border-[#E5E0D6] px-3 py-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={draft.show_title !== false}
              onChange={(e) => setDraft({ ...draft, show_title: e.target.checked })}
            />
            {draft.show_title !== false ? 'Title Visible' : 'Title Hidden'}
          </label>
<input
            placeholder="Badge text (e.g. UP TO 60% OFF)"
            value={draft.badge_text}
            onChange={(e) => setDraft({ ...draft, badge_text: e.target.value })}
            className="border border-[#E5E0D6] px-3 py-2 text-sm"
          />
          <input
            placeholder="Subtitle"
            value={draft.subtitle}
            onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
            className="border border-[#E5E0D6] px-3 py-2 text-sm md:col-span-2"
          />
          <div className="flex flex-col sm:flex-row gap-2 md:col-span-2">
            <input
              required
              placeholder="Image URL (/uploads/... or https://...)"
              value={draft.image_url}
              onChange={(e) => setDraft({ ...draft, image_url: e.target.value })}
              className="flex-1 border border-[#E5E0D6] px-3 py-2 text-sm"
            />
            <label className="inline-flex items-center justify-center gap-2 px-3 py-2 bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer shrink-0">
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Upload'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleUpload(e.target.files?.[0])}
              />
            </label>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">Mobile Banner Image (Portrait, Optional)</label>
                <div className="flex items-center gap-2">
            <input
              type="text"
              value={draft.mobile_image_url || ''}
              onChange={(e) => setDraft({ ...draft, mobile_image_url: e.target.value })}
              placeholder="https://... or /banners/dhanak-mobile.jpg"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
                  <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F3A] text-white text-sm font-medium rounded-lg cursor-pointer hover:bg-[#132f54] shrink-0">
                    <span>{uploadingMobile ? 'Uploading...' : 'Upload'}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; setUploadingMobile(true); try { const fd = new FormData(); fd.append('image', file); const res = await fetch('/api/admin/upload', { method: 'POST', credentials: 'include', body: fd }); const data = await res.json().catch(() => ({})); const url = data?.url || data?.secure_url || data?.image_url || ''; if (res.ok && url) setDraft((prev) => ({ ...prev, mobile_image_url: url })); } finally { setUploadingMobile(false); e.target.value = ''; } }} />
                  </label>
                </div>
          </div>
          <input
            placeholder="CTA Text"
            value={draft.cta_text}
            onChange={(e) => setDraft({ ...draft, cta_text: e.target.value })}
            className="border border-[#E5E0D6] px-3 py-2 text-sm"
          />
          <input
            placeholder="CTA Link (e.g. /products?sale=1)"
            value={draft.cta_link}
            onChange={(e) => setDraft({ ...draft, cta_link: e.target.value })}
            className="border border-[#E5E0D6] px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={1}
            placeholder="Sort Order"
            value={draft.sort_order}
            onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value || 1) })}
            className="border border-[#E5E0D6] px-3 py-2 text-sm"
          />
          <label className="inline-flex items-center gap-2 text-sm text-[#0B1F3A]">
            <input
              type="checkbox"
              checked={draft.is_active}
              onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
            />
            Active on HomePage
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C9A227] text-[#0B1F3A] text-xs font-semibold uppercase tracking-wider disabled:opacity-60"
        >
          <Plus className="w-4 h-4" />
          {saving ? 'Saving...' : editingId ? 'Update Banner' : 'Save Banner'}
        </button>
      </form>

      <div className="bg-white border border-[#E5E0D6] divide-y divide-[#E5E0D6]">
        <div className="px-5 py-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#0B1F3A]">Saved Banners ({banners.length})</span>
          <button
            type="button"
            onClick={() => void loadBanners()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs text-[#0B1F3A]/70 hover:text-[#0B1F3A]"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
        {banners.map((b) => (
          <div key={b.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
              <img
                src={b.image_url}
                alt={b.title}
                className="w-24 sm:w-28 h-14 shrink-0 object-cover border border-[#E5E0D6] bg-[#0B1F3A]"
              />
              <div>
                <p className="text-sm font-semibold text-[#0B1F3A]">
                  #{b.sort_order} — {b.title}{' '}
                  {b.badge_text && (
                    <span className="ml-2 text-xs text-[#C9A227] uppercase">{b.badge_text}</span>
                  )}
                </p>
                <p className="text-xs text-[#0B1F3A]/65">
                  {b.cta_text || 'Shop Now'} → {b.cta_link || '/products'} ·{' '}
                  {b.is_active ? 'Active' : 'Hidden'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void toggleActive(b)}
                className="p-2 border border-[#E5E0D6] text-[#0B1F3A]"
                title="Toggle Active"
              >
                {b.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => startEdit(b)}
                className="p-2 border border-[#E5E0D6] text-[#0B1F3A]"
                title="Edit"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => void removeBanner(b.id)}
                className="p-2 border border-rose-200 text-rose-700"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
