import React, { useState, useEffect } from 'react';
import { Trash2, Plus, Upload, Save, Check, X, Edit3, Download } from 'lucide-react';
import { apiRequest, formatPKR } from '../../api';
import type {
  Category,
  Subcategory,
  Brand,
  Coupon,
  Banner,
  Review,
  ContactInquiry,
  NewsletterSubscriber,
} from '../../types';
import { SafeImage } from '../../components/SafeImage';

export interface AdminCustomer {
  id: number;
  name: string;
  email: string;
  phone: string;
  city: string;
  is_active: number;
  created_at: string;
  order_count: number;
  total_spent: number;
}

interface SharedProps {
  onReload: () => Promise<void>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  uploadImage: (file: File) => Promise<string>;
  requestConfirm: (title: string, message: string, onConfirm: () => Promise<void>) => void;
}

export function AdminCategoriesSection({
  categories,
  onReload,
  showToast,
  uploadImage,
  requestConfirm,
}: SharedProps & { categories: Category[] }) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(4);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setImageUrl('');
    setSortOrder(categories.length + 1);
    setIsActive(true);
  };

  const startEdit = (c: Category) => {
    setEditingId(c.id);
    setName(c.name);
    setDescription(c.description);
    setImageUrl(c.image_url);
    setSortOrder(c.sort_order);
    setIsActive(Boolean(c.is_active));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { name, description, image_url: imageUrl, sort_order: sortOrder, is_active: isActive };
      if (editingId) {
        await apiRequest(`/api/admin/categories/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Main category updated across storefront.');
      } else {
        await apiRequest('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Main category added and published to storefront.');
      }
      resetForm();
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save category.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (c: Category) => {
    requestConfirm(
      'Delete Main Category',
      `Are you sure you want to delete "${c.name}"? This can only proceed if no products are assigned to it.`,
      async () => {
        try {
          await apiRequest(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
          await onReload();
          showToast('Category deleted.', 'info');
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Cannot delete category.', 'error');
        }
      }
    );
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#E5E0D6] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">
            {editingId ? 'Edit Main Category' : 'Add Main Category'}
          </h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-[#0B1F3A]/65 hover:text-[#0B1F3A] cursor-pointer">
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            required
            placeholder="Category Name (e.g. Home Textiles)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 border border-[#E5E0D6] text-sm"
          />
          <input
            type="text"
            placeholder="Image URL or upload"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="px-3 py-2 border border-[#E5E0D6] text-sm"
          />
          <div className="flex gap-2">
            <label className="flex-1 px-3 py-2 border border-[#E5E0D6] bg-[#F8F6F2] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer hover:border-[#0B1F3A]">
              <Upload className="w-3.5 h-3.5" />
              Upload Image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const url = await uploadImage(f);
                    if (url) setImageUrl(url);
                  }
                }}
              />
            </label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="w-20 px-2.5 py-2 border border-[#E5E0D6] text-sm tabular-nums"
              title="Sort order"
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 items-center">
          <input
            type="text"
            placeholder="Short storefront description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="flex-1 w-full px-3 py-2 border border-[#E5E0D6] text-sm"
          />
          <label className="flex items-center gap-2 text-xs font-medium whitespace-nowrap cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#0B1F3A]"
            />
            Visible
          </label>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 bg-[#0B1F3A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {editingId ? <Save className="w-3.5 h-3.5 text-[#C9A227]" /> : <Plus className="w-4 h-4 text-[#C9A227]" />}
            {editingId ? 'Save Changes' : 'Add Category'}
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8F6F2] border-b border-[#E5E0D6] text-xs uppercase text-[#0B1F3A]/65">
            <tr>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Subcategories</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1ECE3]">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-medium text-[#0B1F3A] flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#F1ECE3] overflow-hidden shrink-0">
                    <SafeImage src={c.image_url} alt={c.name} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <p>{c.name}</p>
                    <p className="text-xs text-[#0B1F3A]/55 line-clamp-1">{c.description}</p>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[#0B1F3A]/70">{c.slug}</td>
                <td className="px-4 py-3 tabular-nums">{c.subcategories.length}</td>
                <td className="px-4 py-3 tabular-nums">{c.product_count ?? 0}</td>
                <td className="px-4 py-3 text-xs">{c.is_active ? 'Visible' : 'Hidden'}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => startEdit(c)}
                    className="p-1.5 text-[#0B1F3A]/60 hover:text-[#0B1F3A] cursor-pointer"
                    aria-label={`Edit ${c.name}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c)}
                    className="p-1.5 text-[#0B1F3A]/50 hover:text-red-700 cursor-pointer"
                    aria-label={`Delete ${c.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSubcategoriesSection({
  categories,
  subcategories,
  onReload,
  showToast,
  requestConfirm,
}: SharedProps & { categories: Category[]; subcategories: Subcategory[] }) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number>(categories[1]?.id || categories[0]?.id || 1);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [filterCat, setFilterCat] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setImageUrl('');
    setIsActive(true);
  };

  const startEdit = (s: Subcategory) => {
    setEditingId(s.id);
    setCategoryId(s.category_id);
    setName(s.name);
    setDescription(s.description || '');
    setImageUrl(s.image_url || '');
    setIsActive(Boolean(s.is_active));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest<{ url: string }>('/api/admin/upload', { method: 'POST', body: fd });
      setImageUrl(res.url);
      showToast('Subcategory image uploaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        category_id: categoryId,
        name,
        description,
        image_url: imageUrl.trim() || categories.find((c) => c.id === categoryId)?.image_url || '',
        is_active: isActive,
      };
      if (editingId) {
        await apiRequest(`/api/admin/subcategories/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Subcategory updated across storefront.');
      } else {
        await apiRequest('/api/admin/subcategories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Fabric subcategory created — now live in storefront menus & filters!');
      }
      resetForm();
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save subcategory.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (s: Subcategory) => {
    requestConfirm(
      'Delete Fabric Subcategory',
      `Are you sure you want to delete "${s.name}"?`,
      async () => {
        try {
          await apiRequest(`/api/admin/subcategories/${s.id}`, { method: 'DELETE' });
          await onReload();
          showToast('Subcategory deleted.', 'info');
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Cannot delete subcategory.', 'error');
        }
      }
    );
  };

  const visibleSubs = filterCat
    ? subcategories.filter((s) => String(s.category_id) === filterCat)
    : subcategories;

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#E5E0D6] p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">
              {editingId ? 'Edit Fabric Subcategory' : 'Add Dynamic Fabric Subcategory'}
            </h3>
            <p className="text-xs text-[#0B1F3A]/60">
              New or edited subcategories under Men, Women, or Kids automatically update the website navigation and filters.
            </p>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-[#0B1F3A]/65 hover:text-[#0B1F3A] cursor-pointer">
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(Number(e.target.value))}
            className="px-3 py-2 border border-[#E5E0D6] text-sm bg-white"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Subcategory Name (e.g. Swiss Voile)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 border border-[#E5E0D6] text-sm"
          />
          <input
            type="text"
            placeholder="Short description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="px-3 py-2 border border-[#E5E0D6] text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {imageUrl && (
            <img
              src={imageUrl}
              alt={name || 'Subcategory preview'}
              referrerPolicy="no-referrer"
              className="w-10 h-10 object-cover border border-[#E5E0D6] shrink-0"
            />
          )}
          <input
            type="text"
            placeholder="Subcategory image path or URL (e.g. /src/assets/images/subcategories/...)"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="flex-1 min-w-[220px] px-3 py-2 border border-[#E5E0D6] text-sm"
          />
          <label className="px-3.5 py-2 border border-[#E5E0D6] bg-[#F8F6F2] text-xs font-medium text-[#0B1F3A] hover:border-[#0B1F3A] cursor-pointer">
            {uploading ? 'Uploading...' : 'Upload Image'}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} className="hidden" />
          </label>
        </div>
        <div className="flex items-center gap-5">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 bg-[#0B1F3A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {editingId ? <Save className="w-3.5 h-3.5 text-[#C9A227]" /> : <Plus className="w-4 h-4 text-[#C9A227]" />}
            {editingId ? 'Save Subcategory' : 'Create Subcategory'}
          </button>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#0B1F3A]"
            />
            Visible on storefront
          </label>
        </div>
      </form>

      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-[#0B1F3A]/70 tabular-nums">
          Total Subcategories: <strong>{visibleSubs.length}</strong>
        </p>
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="px-3 py-1.5 bg-white border border-[#E5E0D6] text-xs font-medium"
        >
          <option value="">All Main Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8F6F2] border-b border-[#E5E0D6] text-xs uppercase text-[#0B1F3A]/65">
            <tr>
              <th className="px-4 py-3">Image</th>
              <th className="px-4 py-3">Main Category</th>
              <th className="px-4 py-3">Subcategory</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1ECE3]">
            {visibleSubs.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-2">
                  <div className="w-11 h-11 bg-[#F8F6F2] border border-[#E5E0D6] overflow-hidden">
                    <SafeImage src={s.image_url} alt={s.name} className="w-full h-full object-cover" />
                  </div>
                </td>
                <td className="px-4 py-2.5 text-xs font-semibold text-[#A68218] uppercase">
                  {s.category_name}
                </td>
                <td className="px-4 py-2.5 font-medium text-[#0B1F3A]">{s.name}</td>
                <td className="px-4 py-2.5 font-mono text-xs text-[#0B1F3A]/65">{s.slug}</td>
                <td className="px-4 py-2.5 tabular-nums">{s.product_count ?? 0}</td>
                <td className="px-4 py-2.5 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => startEdit(s)}
                    className="p-1.5 text-[#0B1F3A]/60 hover:text-[#0B1F3A] cursor-pointer"
                    aria-label={`Edit ${s.name}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(s)}
                    className="p-1.5 text-[#0B1F3A]/50 hover:text-red-700 cursor-pointer"
                    aria-label={`Delete ${s.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminBrandsSection({
  brands,
  onReload,
  showToast,
  requestConfirm,
}: SharedProps & { brands: Brand[] }) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiRequest(`/api/admin/brands/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({ name, description, is_active: true }),
        });
        showToast('Brand updated.');
      } else {
        await apiRequest('/api/admin/brands', {
          method: 'POST',
          body: JSON.stringify({ name, description }),
        });
        showToast('Brand added.');
      }
      setEditingId(null);
      setName('');
      setDescription('');
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save brand.', 'error');
    }
  };

  const handleDelete = (b: Brand) => {
    requestConfirm(
      'Remove Brand',
      `Remove brand "${b.name}" from the catalog? Existing products will remain active.`,
      async () => {
        await apiRequest(`/api/admin/brands/${b.id}`, { method: 'DELETE' });
        await onReload();
        showToast('Brand removed.', 'info');
      }
    );
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#E5E0D6] p-6 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          required
          placeholder="Brand / Collection Line Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 px-3 py-2 border border-[#E5E0D6] text-sm"
        />
        <input
          type="text"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="flex-1 px-3 py-2 border border-[#E5E0D6] text-sm"
        />
        <button type="submit" className="px-5 py-2 bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer whitespace-nowrap">
          {editingId ? 'Save Brand' : 'Add Brand'}
        </button>
        {editingId && (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setName('');
              setDescription('');
            }}
            className="px-3 py-2 border border-[#E5E0D6] text-xs cursor-pointer"
          >
            Cancel
          </button>
        )}
      </form>

      <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8F6F2] border-b border-[#E5E0D6] text-xs uppercase text-[#0B1F3A]/65">
            <tr>
              <th className="px-4 py-3">Brand</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1ECE3]">
            {brands.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3 font-medium text-[#0B1F3A]">{b.name}</td>
                <td className="px-4 py-3 text-xs text-[#0B1F3A]/70">{b.description}</td>
                <td className="px-4 py-3 tabular-nums">{b.product_count ?? 0}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(b.id);
                      setName(b.name);
                      setDescription(b.description || '');
                    }}
                    className="p-1.5 text-[#0B1F3A]/60 hover:text-[#0B1F3A] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(b)}
                    className="p-1.5 text-[#0B1F3A]/50 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCustomersSection({
  customers,
  onReload,
  showToast,
}: SharedProps & { customers: AdminCustomer[] }) {
  const toggleActive = async (c: AdminCustomer) => {
    await apiRequest(`/api/admin/customers/${c.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !c.is_active }),
    });
    await onReload();
    showToast(`Customer ${c.is_active ? 'suspended' : 'reactivated'}.`, 'info');
  };

  return (
    <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-[#F8F6F2] border-b border-[#E5E0D6] text-xs uppercase text-[#0B1F3A]/65">
          <tr>
            <th className="px-4 py-3">Customer</th>
            <th className="px-4 py-3">Contact</th>
            <th className="px-4 py-3">Orders</th>
            <th className="px-4 py-3">Total Spent</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1ECE3]">
          {customers.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#0B1F3A]/60">
                No registered customer accounts yet. Customers who register on the storefront will appear here.
              </td>
            </tr>
          ) : (
            customers.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-medium text-[#0B1F3A]">{c.name}</td>
                <td className="px-4 py-3 text-xs text-[#0B1F3A]/70">
                  {c.email} {c.phone ? `· ${c.phone}` : ''}
                </td>
                <td className="px-4 py-3 tabular-nums">{c.order_count}</td>
                <td className="px-4 py-3 tabular-nums font-medium">{formatPKR(c.total_spent)}</td>
                <td className="px-4 py-3 text-xs font-medium">
                  {c.is_active ? 'Active' : 'Suspended'}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => void toggleActive(c)}
                    className="px-3 py-1 border border-[#E5E0D6] text-xs hover:border-[#0B1F3A] cursor-pointer"
                  >
                    {c.is_active ? 'Suspend' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function AdminCouponsSection({
  coupons,
  onReload,
  showToast,
  requestConfirm,
}: SharedProps & { coupons: Coupon[] }) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrder, setMinOrder] = useState(2000);
  const [expiresAt, setExpiresAt] = useState('2027-12-31');
  const [isActive, setIsActive] = useState(true);

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setDescription('');
    setDiscountType('percentage');
    setDiscountValue(10);
    setMinOrder(2000);
    setExpiresAt('2027-12-31');
    setIsActive(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        code,
        description,
        discount_type: discountType,
        discount_value: discountValue,
        min_order_amount: minOrder,
        expires_at: expiresAt,
        is_active: isActive,
      };
      if (editingId) {
        await apiRequest(`/api/admin/coupons/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Coupon updated.');
      } else {
        await apiRequest('/api/admin/coupons', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Promotional coupon created.');
      }
      resetForm();
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save coupon.', 'error');
    }
  };

  const handleDelete = (c: Coupon) => {
    requestConfirm(
      'Delete Coupon Code',
      `Delete promotional code "${c.code}"? Customers will no longer be able to apply it.`,
      async () => {
        await apiRequest(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
        await onReload();
        showToast('Coupon removed.', 'info');
      }
    );
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#E5E0D6] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">
            {editingId ? `Edit Coupon (${code})` : 'Create Coupon / Promotion'}
          </h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-[#0B1F3A]/65 cursor-pointer">
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="text"
            required
            disabled={Boolean(editingId)}
            placeholder="Code (e.g. EID15)"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="px-3 py-2 border border-[#E5E0D6] text-sm font-mono uppercase disabled:bg-[#F8F6F2]"
          />
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
            className="px-3 py-2 border border-[#E5E0D6] text-sm bg-white"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed PKR Amount</option>
          </select>
          <input
            type="number"
            required
            min={1}
            value={discountValue}
            onChange={(e) => setDiscountValue(Number(e.target.value))}
            placeholder="Discount Value"
            className="px-3 py-2 border border-[#E5E0D6] text-sm tabular-nums"
          />
          <input
            type="number"
            min={0}
            value={minOrder}
            onChange={(e) => setMinOrder(Number(e.target.value))}
            placeholder="Min Order (PKR)"
            className="px-3 py-2 border border-[#E5E0D6] text-sm tabular-nums"
          />
          <input
            type="date"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            className="px-3 py-2 border border-[#E5E0D6] text-sm"
          />
          <input
            type="text"
            placeholder="Promo description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="px-3 py-2 border border-[#E5E0D6] text-sm"
          />
        </div>
        <div className="flex items-center gap-5">
          <button type="submit" className="px-5 py-2 bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer">
            {editingId ? 'Update Coupon' : 'Save Coupon'}
          </button>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#0B1F3A]"
            />
            Active
          </label>
        </div>
      </form>

      <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8F6F2] border-b border-[#E5E0D6] text-xs uppercase text-[#0B1F3A]/65">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Min Order</th>
              <th className="px-4 py-3">Used</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1ECE3]">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-mono font-semibold text-[#0B1F3A]">{c.code}</td>
                <td className="px-4 py-3 tabular-nums">
                  {c.discount_type === 'percentage' ? `${c.discount_value}%` : formatPKR(c.discount_value)}
                </td>
                <td className="px-4 py-3 tabular-nums">{formatPKR(c.min_order_amount)}</td>
                <td className="px-4 py-3 tabular-nums">
                  {c.used_count} / {c.max_uses}
                </td>
                <td className="px-4 py-3 text-xs">{c.is_active ? 'Active' : 'Paused'}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(c.id);
                      setCode(c.code);
                      setDescription(c.description || '');
                      setDiscountType(c.discount_type);
                      setDiscountValue(c.discount_value);
                      setMinOrder(c.min_order_amount);
                      setExpiresAt(c.expires_at || '');
                      setIsActive(Boolean(c.is_active));
                    }}
                    className="p-1.5 text-[#0B1F3A]/60 hover:text-[#0B1F3A] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c)}
                    className="p-1.5 text-[#0B1F3A]/50 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminBannersSection({
  banners,
  onReload,
  showToast,
  uploadImage,
  requestConfirm,
}: SharedProps & { banners: Banner[] }) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [ctaText, setCtaText] = useState('Shop Collection');
  const [ctaLink, setCtaLink] = useState('/products');
  const [imageUrl, setImageUrl] = useState('/src/assets/images/hero_winter_khaddar_1797405949116.jpg');
  const [isActive, setIsActive] = useState(true);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setBadgeText('');
    setCtaText('Shop Collection');
    setCtaLink('/products');
    setImageUrl('/src/assets/images/hero_winter_khaddar_1797405949116.jpg');
    setIsActive(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        title,
        subtitle,
        badge_text: badgeText,
        cta_text: ctaText,
        cta_link: ctaLink,
        image_url: imageUrl,
        sort_order: editingId ? 1 : banners.length + 1,
        is_active: isActive,
      };
      if (editingId) {
        await apiRequest(`/api/admin/banners/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Banner slide updated.');
      } else {
        await apiRequest('/api/admin/banners', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Homepage banner slider added.');
      }
      resetForm();
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save banner.', 'error');
    }
  };

  const handleDelete = (b: Banner) => {
    requestConfirm(
      'Delete Banner Slide',
      `Delete homepage banner "${b.title}"?`,
      async () => {
        await apiRequest(`/api/admin/banners/${b.id}`, { method: 'DELETE' });
        await onReload();
        showToast('Banner deleted.', 'info');
      }
    );
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#E5E0D6] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">
            {editingId ? 'Edit Homepage Banner' : 'Add Homepage Slider Banner'}
          </h3>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-[#0B1F3A]/65 cursor-pointer">
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            required
            placeholder="Campaign Headline"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 border border-[#E5E0D6] text-sm"
          />
          <input
            type="text"
            placeholder="Kicker (e.g. Summer Lawn 2026)"
            value={badgeText}
            onChange={(e) => setBadgeText(e.target.value)}
            className="px-3 py-2 border border-[#E5E0D6] text-sm"
          />
          <input
            type="text"
            placeholder="Button Label"
            value={ctaText}
            onChange={(e) => setCtaText(e.target.value)}
            className="px-3 py-2 border border-[#E5E0D6] text-sm"
          />
          <input
            type="text"
            placeholder="Button Route (e.g. /category/women)"
            value={ctaLink}
            onChange={(e) => setCtaLink(e.target.value)}
            className="px-3 py-2 border border-[#E5E0D6] text-sm"
          />
        </div>
        <input
          type="text"
          placeholder="Subtitle / campaign description"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          className="w-full px-3 py-2 border border-[#E5E0D6] text-sm"
        />
        <div className="flex flex-col sm:flex-row gap-3 items-center">
          <input
            type="text"
            required
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Banner Image URL"
            className="flex-1 w-full px-3 py-2 border border-[#E5E0D6] text-sm"
          />
          <label className="px-4 py-2 border border-[#E5E0D6] bg-[#F8F6F2] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            Upload Banner
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) {
                  const url = await uploadImage(f);
                  if (url) setImageUrl(url);
                }
              }}
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs font-medium whitespace-nowrap cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#0B1F3A]"
            />
            Active
          </label>
          <button type="submit" className="px-6 py-2 bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer whitespace-nowrap">
            {editingId ? 'Save Slide' : 'Publish Slide'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {banners.map((b) => (
          <div key={b.id} className="bg-white border border-[#E5E0D6] overflow-hidden flex flex-col">
            <div className="h-40 bg-[#F1ECE3]">
              <SafeImage src={b.image_url} alt={b.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#A68218] font-medium">
                  {b.badge_text} · {b.is_active ? 'Active' : 'Hidden'}
                </p>
                <p className="font-serif font-semibold text-[#0B1F3A]">{b.title}</p>
                <p className="text-xs text-[#0B1F3A]/65 mt-1 line-clamp-2">{b.subtitle}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(b.id);
                    setTitle(b.title);
                    setSubtitle(b.subtitle || '');
                    setBadgeText(b.badge_text || '');
                    setCtaText(b.cta_text || 'Shop Now');
                    setCtaLink(b.cta_link || '/products');
                    setImageUrl(b.image_url);
                    setIsActive(Boolean(b.is_active));
                  }}
                  className="p-1.5 text-[#0B1F3A]/60 hover:text-[#0B1F3A] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(b)}
                  className="p-1.5 text-[#0B1F3A]/50 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminReviewsSection({
  reviews,
  onReload,
  showToast,
  requestConfirm,
}: SharedProps & { reviews: Review[] }) {
  const updateStatus = async (id: number, status: 'approved' | 'rejected') => {
    await apiRequest(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await onReload();
    showToast(`Review marked as ${status}.`, 'info');
  };

  const remove = (r: Review) => {
    requestConfirm(
      'Delete Customer Review',
      `Permanently remove the review by "${r.customer_name}" on ${r.product_name}?`,
      async () => {
        await apiRequest(`/api/admin/reviews/${r.id}`, { method: 'DELETE' });
        await onReload();
        showToast('Review deleted.', 'info');
      }
    );
  };

  return (
    <div className="bg-white border border-[#E5E0D6] divide-y divide-[#F1ECE3]">
      {reviews.map((r) => (
        <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#A68218] font-medium">
              {r.product_name} · Rating: {r.rating}/5 · Status: {r.status}
            </p>
            <p className="font-semibold text-sm text-[#0B1F3A]">
              {r.customer_name} {r.title ? `— ${r.title}` : ''}
            </p>
            <p className="text-sm text-[#0B1F3A]/75">{r.comment}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void updateStatus(r.id, 'approved')}
              className="p-2 border border-[#E5E0D6] text-[#166534] hover:border-[#166534] cursor-pointer"
              title="Approve"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void updateStatus(r.id, 'rejected')}
              className="p-2 border border-[#E5E0D6] text-amber-700 hover:border-amber-700 cursor-pointer"
              title="Hide"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => remove(r)}
              className="p-2 border border-[#E5E0D6] text-red-700 hover:border-red-700 cursor-pointer"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminInquiriesSection({
  inquiries,
  onReload,
  showToast,
  requestConfirm,
}: SharedProps & { inquiries: ContactInquiry[] }) {
  const [notesDraft, setNotesDraft] = useState<Record<number, string>>({});

  const updateInquiry = async (
    inq: ContactInquiry,
    status: 'new' | 'in_progress' | 'resolved',
    adminNotes?: string
  ) => {
    await apiRequest(`/api/admin/inquiries/${inq.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        admin_notes: adminNotes !== undefined ? adminNotes : notesDraft[inq.id] ?? inq.admin_notes,
      }),
    });
    await onReload();
    showToast('Inquiry updated.', 'info');
  };

  const removeInquiry = (inq: ContactInquiry) => {
    requestConfirm(
      'Delete Inquiry',
      `Delete customer inquiry "${inq.subject}" from ${inq.name}?`,
      async () => {
        await apiRequest(`/api/admin/inquiries/${inq.id}`, { method: 'DELETE' });
        await onReload();
        showToast('Inquiry deleted.', 'info');
      }
    );
  };

  return (
    <div className="bg-white border border-[#E5E0D6] divide-y divide-[#F1ECE3]">
      {inquiries.length === 0 ? (
        <div className="p-10 text-center text-sm text-[#0B1F3A]/60">
          No customer inquiries submitted yet. Messages sent via Contact Us will appear here.
        </div>
      ) : (
        inquiries.map((inq) => (
          <div key={inq.id} className="p-5 space-y-3">
            <div className="flex flex-col sm:flex-row justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-[#0B1F3A]/55">
                  {inq.name} · {inq.email} {inq.phone ? `· ${inq.phone}` : ''}
                </p>
                <p className="font-semibold text-sm text-[#0B1F3A]">{inq.subject}</p>
                <p className="text-sm text-[#0B1F3A]/75">{inq.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-start">
                <select
                  value={inq.status}
                  onChange={(e) =>
                    void updateInquiry(inq, e.target.value as 'new' | 'in_progress' | 'resolved')
                  }
                  className="px-3 py-1.5 border border-[#E5E0D6] text-xs font-medium bg-white"
                >
                  <option value="new">New</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
                <button
                  type="button"
                  onClick={() => removeInquiry(inq)}
                  className="p-1.5 text-[#0B1F3A]/50 hover:text-red-700 cursor-pointer"
                  aria-label="Delete inquiry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Internal support note..."
                value={notesDraft[inq.id] ?? inq.admin_notes ?? ''}
                onChange={(e) => setNotesDraft((prev) => ({ ...prev, [inq.id]: e.target.value }))}
                className="flex-1 px-3 py-1.5 border border-[#E5E0D6] text-xs"
              />
              <button
                type="button"
                onClick={() => void updateInquiry(inq, inq.status, notesDraft[inq.id] ?? inq.admin_notes)}
                className="px-3 py-1.5 border border-[#0B1F3A] text-xs font-medium hover:bg-[#0B1F3A] hover:text-white transition-colors cursor-pointer"
              >
                Save Note
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function AdminNewsletterSection({
  subscribers,
  onReload,
  showToast,
  requestConfirm,
}: SharedProps & { subscribers: NewsletterSubscriber[] }) {
  const handleRemove = (sub: NewsletterSubscriber) => {
    requestConfirm(
      'Remove Subscriber',
      `Remove "${sub.email}" from the newsletter mailing list?`,
      async () => {
        await apiRequest(`/api/admin/newsletter/${sub.id}`, { method: 'DELETE' });
        await onReload();
        showToast('Subscriber removed.', 'info');
      }
    );
  };

  const exportCsv = () => {
    const rows = [
      ['Email', 'Subscribed At'],
      ...subscribers.map((s) => [s.email, s.created_at]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trs-textiles-newsletter-subscribers.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#0B1F3A]/70 tabular-nums">
          Total Newsletter Subscribers: <strong>{subscribers.length}</strong>
        </p>
        {subscribers.length > 0 && (
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#16325B] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#C9A227]" />
            Export CSV
          </button>
        )}
      </div>

      <div className="bg-white border border-[#E5E0D6] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8F6F2] border-b border-[#E5E0D6] text-xs uppercase text-[#0B1F3A]/65">
            <tr>
              <th className="px-4 py-3">Email Address</th>
              <th className="px-4 py-3">Subscribed On</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1ECE3]">
            {subscribers.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-10 text-center text-sm text-[#0B1F3A]/60">
                  No newsletter signups yet. Footer subscriptions will appear here automatically.
                </td>
              </tr>
            ) : (
              subscribers.map((sub) => (
                <tr key={sub.id}>
                  <td className="px-4 py-3 font-medium text-[#0B1F3A]">{sub.email}</td>
                  <td className="px-4 py-3 text-xs text-[#0B1F3A]/65">
                    {new Date(sub.created_at).toLocaleDateString('en-PK', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemove(sub)}
                      className="p-1.5 text-[#0B1F3A]/50 hover:text-red-700 cursor-pointer"
                      aria-label={`Remove ${sub.email}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSettingsSection({
  initialSettings,
  onReload,
  showToast,
}: SharedProps & { initialSettings: Record<string, string> }) {
  const [form, setForm] = useState<Record<string, string>>(initialSettings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(initialSettings);
  }, [initialSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ settings: form }),
      });
      await onReload();
      showToast('Website settings updated across storefront.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const fields: { key: string; label: string; placeholder?: string; full?: boolean }[] = [
    { key: 'store_name', label: 'Store Name' },
    { key: 'tagline', label: 'Brand Tagline' },
    { key: 'announcement_bar', label: 'Top Announcement Bar Message', full: true },
    { key: 'support_email', label: 'Customer Care Email' },
    { key: 'support_phone', label: 'Support Phone' },
    { key: 'whatsapp_number', label: 'WhatsApp Number (with country code)' },
    { key: 'free_shipping_threshold', label: 'Free Shipping Threshold (PKR)' },
    { key: 'standard_shipping_fee', label: 'Standard Shipping Fee (PKR)' },
    { key: 'bank_account_details', label: 'Bank Transfer IBAN & Account Details', full: true },
    { key: 'jazzcash_account_details', label: 'JazzCash / EasyPaisa Account Details', full: true },
    { key: 'instagram_url', label: 'Instagram Profile URL', placeholder: 'https://instagram.com/...' },
    { key: 'facebook_url', label: 'Facebook Page URL', placeholder: 'https://facebook.com/...' },
    { key: 'tiktok_url', label: 'TikTok Profile URL', placeholder: 'https://tiktok.com/@...' },
    { key: 'google_analytics_id', label: 'Google Analytics 4 ID (Optional)', placeholder: 'G-XXXXXXXXXX' },
    { key: 'meta_pixel_id', label: 'Meta Pixel ID (Optional)', placeholder: '123456789012345' },
  ];

  const paymentToggles: { key: string; label: string; defaultOn: boolean }[] = [
    { key: 'cod_enabled', label: 'Cash on Delivery (COD)', defaultOn: true },
    { key: 'bank_transfer_enabled', label: 'Direct Bank Transfer (IBFT / Raast)', defaultOn: true },
    { key: 'jazzcash_enabled', label: 'JazzCash / EasyPaisa Mobile Wallet', defaultOn: true },
    { key: 'card_gateway_enabled', label: 'Online Debit / Credit Card Gateway', defaultOn: false },
  ];

  return (
    <form onSubmit={handleSave} className="bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-6 max-w-3xl">
      <h3 className="font-serif text-xl font-semibold text-[#0B1F3A] border-b border-[#F1ECE3] pb-3">
        Storefront, Payments &amp; Social Settings
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map((f) => (
          <div key={f.key} className={f.full ? 'sm:col-span-2' : ''}>
            <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1.5">{f.label}</label>
            <input
              type="text"
              value={form[f.key] || ''}
              placeholder={f.placeholder || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
              className="w-full px-3.5 py-2 border border-[#E5E0D6] text-sm"
            />
          </div>
        ))}
      </div>

      <div className="pt-4 border-t border-[#F1ECE3] space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1F3A]/70">
          Enabled Checkout Payment Methods
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {paymentToggles.map((t) => {
            const checked = t.defaultOn ? form[t.key] !== 'false' : form[t.key] === 'true';
            return (
              <label
                key={t.key}
                className="flex items-center gap-2.5 p-3 border border-[#E5E0D6] bg-[#F8F6F2] text-xs font-medium text-[#0B1F3A] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [t.key]: e.target.checked ? 'true' : 'false' }))
                  }
                  className="accent-[#0B1F3A]"
                />
                {t.label}
              </label>
            );
          })}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
      >
        <Save className="w-4 h-4 text-[#C9A227]" />
        {saving ? 'Saving...' : 'Save Settings'}
      </button>
    </form>
  );
}
