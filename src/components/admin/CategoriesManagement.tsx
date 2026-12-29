import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  Eye,
  X,
} from 'lucide-react';

export interface AdminSubcategory {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  sort_order?: number;
  is_active?: boolean;
  fabric_type?: string;
  show_in_menu?: boolean;
}

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  alt_text?: string;
  sort_order?: number;
  is_active?: boolean;
  show_in_nav?: boolean;
  is_featured?: boolean;
  subcategories?: AdminSubcategory[];
}

type ViewMode = 'list' | 'add-main' | 'add-sub';

const FABRIC_TYPES = ['Cambric', 'Lawn', 'Chiffon', 'Khaddar'] as const;
const CATEGORY_FABRIC_SUGGESTIONS = ['Lawn', 'Cambric', 'Chiffon', 'Khaddar', 'Dhanak', 'Marina', 'Linen', 'Organza', 'Silk', 'Velvet', 'Karandi', 'Cotton'] as const;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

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

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

async function parseJsonSafe(res: Response): Promise<any> {
  const raw = await res.text();
  const contentType = res.headers.get('content-type') || '';
  if (!raw) return {};
  if (!contentType.includes('application/json') && raw.trim().startsWith('<')) {
    throw new Error(`Server returned HTML instead of JSON (HTTP ${res.status}). Check API route.`);
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`Invalid JSON response (HTTP ${res.status}).`);
  }
}

export default function CategoriesManagement() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [activeGroupSlug, setActiveGroupSlug] = useState<string>('all');
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  const [editingMain, setEditingMain] = useState<AdminCategory | null>(null);
  const [editingSub, setEditingSub] = useState<AdminSubcategory | null>(null);

  const [mainName, setMainName] = useState('');
  const [mainSlug, setMainSlug] = useState('');
  const [mainSlugManual, setMainSlugManual] = useState(false);
  const [mainDesc, setMainDesc] = useState('');
  const [mainSortOrder, setMainSortOrder] = useState(1);
  const [mainBanner, setMainBanner] = useState('');
  const [mainAltText, setMainAltText] = useState('');
  const [mainActive, setMainActive] = useState(true);
  const [mainShowNav, setMainShowNav] = useState(true);
  const [mainFeatured, setMainFeatured] = useState(false);

  const [subParentId, setSubParentId] = useState<number>(0);
  const [subName, setSubName] = useState('');
  const [subSlug, setSubSlug] = useState('');
  const [subSlugManual, setSubSlugManual] = useState(false);
  const [subSortOrder, setSubSortOrder] = useState(1);
  const [subFabric, setSubFabric] = useState<string>('Cambric');
  const [subDesc, setSubDesc] = useState('');
  const [subThumb, setSubThumb] = useState('');
  const [subActive, setSubActive] = useState(true);
  const [subShowMenu, setSubShowMenu] = useState(true);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

    const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [bulkDeletingCategories, setBulkDeletingCategories] = useState(false);
  const [selectedSubcategoryIds, setSelectedSubcategoryIds] = useState<string[]>([]);
  const [bulkDeletingSubcategories, setBulkDeletingSubcategories] = useState(false);

  const toggleSubcategoryRow = (id: string) => {
    setSelectedSubcategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSubcategorySelectAll = (ids: string[]) => {
    const allSelected = ids.length > 0 && ids.every((id) => selectedSubcategoryIds.includes(id));
    setSelectedSubcategoryIds((prev) => {
      const idSet = new Set(ids);
      if (allSelected) return prev.filter((id) => !idSet.has(id));
      return Array.from(new Set([...prev, ...ids]));
    });
  };

  const handleBulkDeleteSubcategories = async (ids: string[]) => {
    if (!ids.length || bulkDeletingSubcategories) return;
    setBulkDeletingSubcategories(true);
    try {
      const results = await Promise.allSettled(
        ids.map(async (id) => {
          const res = await fetch(`/api/admin/subcategories/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
            credentials: 'include',
          });
          if (!res.ok) {
            const data = await parseJsonSafe(res).catch(() => ({}));
            throw new Error(data?.error || `HTTP ${res.status}`);
          }
        })
      );
      const ok = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results
        .map((r, i) => (r.status === 'rejected' ? ids[i] : null))
        .filter((x): x is string => Boolean(x));
      setSelectedSubcategoryIds((prev) => prev.filter((id) => !ids.includes(id) || failed.includes(id)));
      await fetchCategories();
      alert(
        failed.length === 0
          ? `Deleted ${ok} subcategories.`
          : `Deleted ${ok} subcategories. ${failed.length} could not be deleted (check assigned products).`
      );
    } finally {
      setBulkDeletingSubcategories(false);
    }
  };

  const toggleCategoryRow = (id: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleCategorySelectAll = (ids: string[]) => {
    const allSelected = ids.length > 0 && ids.every((id) => selectedCategoryIds.includes(id));
    setSelectedCategoryIds(allSelected ? [] : ids);
  };

  const handleBulkDeleteCategories = async (ids: string[]) => {
    if (!ids.length || bulkDeletingCategories) return;
    if (!confirm(`Delete ${ids.length} selected categories?`)) return;
    setBulkDeletingCategories(true);
    try {
      const results = await Promise.allSettled(
        ids.map(async (id) => {
          const res = await fetch(`/api/admin/categories/${id}`, {
            method: 'DELETE',
            credentials: 'include',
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
      setSelectedCategoryIds(failed);
      await fetchCategories();
      alert(
        failed.length === 0
          ? `Deleted ${ok} categories.`
          : `Deleted ${ok} categories, ${failed.length} failed.`
      );
    } finally {
      setBulkDeletingCategories(false);
    }
  };

  const fetchCategories = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/categories', { headers: getAuthHeaders() });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Failed to load categories');
      const list: AdminCategory[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.categories)
        ? data.categories
        : [];
      setCategories(list);
      setExpandedIds((prev) => {
        if (Object.keys(prev).length > 0) return prev;
        const next: Record<number, boolean> = {};
        for (const c of list) next[c.id] = true;
        return next;
      });
      if (list.length > 0 && !subParentId) {
        setSubParentId(list[0].id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to fetch categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCategories();
  }, []);

  const resetMainForm = (nextOrder?: number) => {
    setMainName('');
    setMainSlug('');
    setMainSlugManual(false);
    setMainDesc('');
    setMainSortOrder(nextOrder ?? categories.length + 1);
    setMainBanner('');
    setMainAltText('');
    setMainActive(true);
    setMainShowNav(true);
    setMainFeatured(false);
  };

  const openAddMain = () => {
    resetMainForm(categories.length + 1);
    setViewMode('add-main');
  };

  const resetSubForm = (parentId?: number) => {
    const chosenParent = parentId ?? subParentId ?? categories[0]?.id ?? 0;
    const parentObj = categories.find((c) => c.id === chosenParent);
    setSubParentId(chosenParent);
    setSubName('');
    setSubSlug('');
    setSubSlugManual(false);
    setSubSortOrder((parentObj?.subcategories?.length || 0) + 1);
    setSubFabric('Cambric');
    setSubDesc('');
    setSubThumb('');
    setSubActive(true);
    setSubShowMenu(true);
  };

  const openAddSub = (parentId?: number) => {
    resetSubForm(parentId);
    setViewMode('add-sub');
  };

  const handleMainNameChange = (val: string) => {
    setMainName(val);
    if (!mainSlugManual) setMainSlug(slugify(val));
    if (!mainAltText && val.trim()) {
      setMainAltText(`${val.trim()} Category Banner`);
    }
  };

  const handleSubNameChange = (val: string) => {
    setSubName(val);
    if (!subSlugManual) {
      const parent = categories.find((c) => c.id === subParentId);
      const prefix = parent ? `${slugify(parent.name)}-` : '';
      setSubSlug(`${prefix}${slugify(val)}`);
    }
  };

  const handleCreateMain = async (goToSubAfter = false) => {
    if (!mainName.trim()) {
      alert('Category Name is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: mainName.trim(),
        slug: slugify(mainSlug || mainName),
        description: mainDesc.trim(),
        image_url: mainBanner.trim(),
        alt_text: mainAltText.trim() || `${mainName.trim()} Banner`,
        sort_order: Number(mainSortOrder) || 0,
        is_active: mainActive,
        show_in_nav: mainShowNav,
        is_featured: mainFeatured,
      };
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Could not create category');
      const createdId = Number(data?.category?.id ?? data?.id ?? 0);
      await fetchCategories();
      showToast('Main category created');
      if (goToSubAfter) {
        openAddSub(createdId || categories[0]?.id);
      } else {
        setViewMode('list');
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to create category');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateSub = async (addAnother = false) => {
    if (!subParentId) {
      alert('Please select a Parent Category.');
      return;
    }
    if (!subName.trim()) {
      alert('Sub-Category Name is required.');
      return;
    }
    setSaving(true);
    try {
      const descParts = [subDesc.trim(), subFabric ? `Fabric: ${subFabric}` : ''].filter(Boolean);
      const payload = {
        category_id: Number(subParentId),
        name: subName.trim(),
        slug: slugify(subSlug || subName),
        description: descParts.join(' — '),
        image_url: subThumb.trim(),
        sort_order: Number(subSortOrder) || 0,
        is_active: subActive,
        fabric_type: subFabric,
        show_in_menu: subShowMenu,
      };
      const res = await fetch('/api/admin/subcategories', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Could not create sub-category');
      await fetchCategories();
      setExpandedIds((prev) => ({ ...prev, [subParentId]: true }));
      showToast('Sub-category saved');
      if (addAnother) {
        resetSubForm(subParentId);
      } else {
        setViewMode('list');
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save sub-category');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMainActive = async (cat: AdminCategory) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ is_active: !cat.is_active }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Update failed');
      await fetchCategories();
      showToast('Category status updated');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not update category');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEditMain = async () => {
    if (!editingMain) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/categories/${editingMain.id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          name: editingMain.name,
          slug: slugify(editingMain.slug || editingMain.name),
          description: editingMain.description || '',
          image_url: editingMain.image_url || '',
          sort_order: Number(editingMain.sort_order ?? 0),
          is_active: Boolean(editingMain.is_active),
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Update failed');
      setEditingMain(null);
      await fetchCategories();
      showToast('Main category updated');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not update category');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMain = async (cat: AdminCategory) => {
    if (!confirm(`Delete "${cat.name}" and its sub-categories?`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Delete failed');
      await fetchCategories();
      showToast('Category deleted');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not delete category');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSubActive = async (sub: AdminSubcategory) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/subcategories/${sub.id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ is_active: !sub.is_active }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Update failed');
      await fetchCategories();
      showToast('Sub-category status updated');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not update sub-category');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEditSub = async () => {
    if (!editingSub) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/subcategories/${editingSub.id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          category_id: Number(editingSub.category_id),
          name: editingSub.name,
          slug: slugify(editingSub.slug || editingSub.name),
          description: editingSub.description || '',
          image_url: editingSub.image_url || '',
          sort_order: Number(editingSub.sort_order ?? 0),
          is_active: Boolean(editingSub.is_active),
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Update failed');
      setEditingSub(null);
      await fetchCategories();
      showToast('Sub-category updated');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not update sub-category');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSub = async (sub: AdminSubcategory) => {
    if (!confirm(`Delete sub-category "${sub.name}"?`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/subcategories/${sub.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Delete failed');
      await fetchCategories();
      showToast('Sub-category deleted');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not delete sub-category');
    } finally {
      setSaving(false);
    }
  };

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((cat) => {
      if (activeGroupSlug !== 'all' && cat.slug !== activeGroupSlug) return false;
      if (!q) return true;
      const catMatch =
        cat.name.toLowerCase().includes(q) || (cat.slug || '').toLowerCase().includes(q);
      const subMatch = (cat.subcategories || []).some(
        (s) => s.name.toLowerCase().includes(q) || (s.slug || '').toLowerCase().includes(q)
      );
      return catMatch || subMatch;
    });
  }, [categories, activeGroupSlug, search]);

  const selectedSubParent = useMemo(
    () => categories.find((c) => c.id === subParentId) || categories[0],
    [categories, subParentId]
  );

  if (viewMode === 'add-main') {
    const previewSubs = [
      { name: 'Lawn', image_url: '' },
      { name: 'Unstitched', image_url: '' },
      { name: 'Kurtas', image_url: '' },
    ];
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D6] bg-white px-3 py-1.5 text-xs font-medium text-[#0B1F3A] hover:bg-[#F8F7F3]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Manage Categories
            </button>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-[#0B1F3A]">
              <Layers className="h-6 w-6 text-[#C9A227]" />
              Add Main Category
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-[#E5E0D6] bg-white p-6 shadow-sm lg:col-span-7">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                Category Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={mainName}
                onChange={(e) => handleMainNameChange(e.target.value)}
                placeholder="e.g. Women"
                className="w-full rounded-lg border border-[#D8D2C5] px-3.5 py-2 text-sm outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                Slug <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={mainSlug}
                onChange={(e) => {
                  setMainSlugManual(true);
                  setMainSlug(slugify(e.target.value));
                }}
                placeholder="women"
                className="w-full rounded-lg border border-[#D8D2C5] px-3.5 py-2 font-mono text-sm outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">Description</label>
              <textarea
                rows={3}
                value={mainDesc}
                onChange={(e) => setMainDesc(e.target.value)}
                placeholder="Premium collection of fabrics and apparel."
                className="w-full rounded-lg border border-[#D8D2C5] px-3.5 py-2 text-sm outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">Sort Order</label>
              <input
                type="number"
                min={0}
                value={mainSortOrder}
                onChange={(e) => setMainSortOrder(Number(e.target.value))}
                className="w-full rounded-lg border border-[#D8D2C5] px-3.5 py-2 text-sm outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#0B1F3A]">Banner Image</label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D8D2C5] bg-[#F8F7F3]/60 px-4 py-5 text-center hover:border-[#0B1F3A]">
                <Upload className="mb-1.5 h-5 w-5 text-[#0B1F3A]" />
                <span className="text-xs font-medium text-[#0B1F3A]">
                  Click to upload or drag and drop
                </span>
                <span className="text-[11px] text-slate-500">JPG, PNG (Max 2MB)</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const dataUrl = await readFileAsDataUrl(file);
                    setMainBanner(dataUrl);
                  }}
                />
              </label>

              {mainBanner && (
                <div className="relative overflow-hidden rounded-lg border border-[#E5E0D6]">
                  <img
                    src={mainBanner}
                    alt={mainAltText || 'Banner preview'}
                    className="h-24 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setMainBanner('')}
                    className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white hover:bg-black"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Alt Text</label>
                <input
                  type="text"
                  value={mainAltText}
                  onChange={(e) => setMainAltText(e.target.value)}
                  placeholder="Category Banner"
                  className="w-full rounded-lg border border-[#D8D2C5] px-3 py-1.5 text-xs outline-none focus:border-[#0B1F3A]"
                />
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[#EFECE6] pt-4">
              <label className="flex items-center justify-between text-sm font-medium text-[#0B1F3A]">
                <span>Active</span>
                <input
                  type="checkbox"
                  checked={mainActive}
                  onChange={(e) => setMainActive(e.target.checked)}
                  className="h-4 w-4 accent-[#0B1F3A]"
                />
              </label>
              <label className="flex items-center justify-between text-sm font-medium text-[#0B1F3A]">
                <span>Show in Header Nav</span>
                <input
                  type="checkbox"
                  checked={mainShowNav}
                  onChange={(e) => setMainShowNav(e.target.checked)}
                  className="h-4 w-4 accent-[#0B1F3A]"
                />
              </label>
              <label className="flex items-center justify-between text-sm font-medium text-[#0B1F3A]">
                <span>Featured</span>
                <input
                  type="checkbox"
                  checked={mainFeatured}
                  onChange={(e) => setMainFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#C9A227]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#EFECE6] pt-4">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="rounded-lg border border-[#D8D2C5] bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleCreateMain(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-medium text-white hover:bg-[#132f55] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Save & Add Sub-Category
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleCreateMain(false)}
                className="rounded-lg bg-[#C9A227] px-4 py-2 text-sm font-semibold text-white hover:bg-[#b28d1b] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Create Category'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#E5E0D6] bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-[#EFECE6] pb-3 text-sm font-semibold text-[#0B1F3A]">
                <Eye className="h-4 w-4 text-[#C9A227]" />
                Live Preview
              </div>

              <div className="overflow-hidden rounded-xl border border-[#E5E0D6] bg-[#F8F7F3]">
                <div className="flex items-center justify-between border-b border-[#E5E0D6] bg-white px-4 py-2.5">
                  <span className="text-xs font-bold tracking-[0.18em] text-[#0B1F3A]">
                    TRS TEXTILE
                  </span>
                  <span className="text-[11px] text-slate-500">Storefront</span>
                </div>

                <div className="relative h-44 w-full bg-[#0B1F3A]">
                  {mainBanner && (
                    <img
                      src={mainBanner}
                      alt={mainAltText || mainName || 'Preview'}
                      className="h-full w-full object-cover opacity-80"
                    />
                  )}
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#0B1F3A]/90 via-[#0B1F3A]/30 to-transparent p-4 text-white">
                    <div className="text-xl font-bold">{mainName || 'Category'}</div>
                    <p className="line-clamp-2 text-xs text-white/85">
                      {mainDesc || 'Collection description preview.'}
                    </p>
                    <span className="mt-2 inline-flex w-fit rounded bg-[#C9A227] px-3 py-1 text-xs font-semibold text-white">
                      Shop Now →
                    </span>
                  </div>
                </div>

                <div className="p-4">
                  <div className="mb-2.5 text-center text-xs font-bold text-[#0B1F3A]">
                    Shop by Category
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {previewSubs.map((item) => (
                      <div
                        key={item.name}
                        className="rounded-lg border border-[#E5E0D6] bg-white p-2 text-center"
                      >
                        <div className="mb-1.5 h-12 w-full rounded bg-[#EFECE6]" />
                        <div className="text-[11px] font-semibold text-[#0B1F3A]">{item.name}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (viewMode === 'add-sub') {
    const existingSubs = selectedSubParent?.subcategories || [];
    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className="font-medium text-[#0B1F3A] hover:underline"
            >
              Manage Categories
            </button>
            <span>&gt;</span>
            <span>{selectedSubParent?.name || 'Select Parent'}</span>
            <span>&gt;</span>
            <span className="font-semibold text-[#0B1F3A]">Add Sub-Category</span>
          </div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-[#0B1F3A]">
            <FolderPlus className="h-6 w-6 text-[#C9A227]" />
            Add Sub-Category
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-[#E5E0D6] bg-white p-6 shadow-sm lg:col-span-7">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                Parent Category <span className="text-rose-600">*</span>
              </label>
              <select
                value={subParentId}
                onChange={(e) => setSubParentId(Number(e.target.value))}
                className="w-full rounded-lg border border-[#D8D2C5] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#0B1F3A]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                Sub-Category Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={subName}
                onChange={(e) => handleSubNameChange(e.target.value)}
                placeholder="e.g. Lawn"
                className="w-full rounded-lg border border-[#D8D2C5] px-3.5 py-2 text-sm outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                Slug <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={subSlug}
                onChange={(e) => {
                  setSubSlugManual(true);
                  setSubSlug(slugify(e.target.value));
                }}
                placeholder="women-lawn"
                className="w-full rounded-lg border border-[#D8D2C5] px-3.5 py-2 font-mono text-sm outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">Sort Order</label>
              <input
                type="number"
                min={0}
                value={subSortOrder}
                onChange={(e) => setSubSortOrder(Number(e.target.value))}
                className="w-full rounded-lg border border-[#D8D2C5] px-3.5 py-2 text-sm outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div>
              <label htmlFor="admin-category-fabric-input" className="mb-1.5 block text-xs font-semibold text-[#0B1F3A]">
                Fabric Type
              </label>
              <input
                id="admin-category-fabric-input"
                type="text"
                list="admin-category-fabric-suggestions"
                value={subFabric}
                onChange={(e) => setSubFabric(e.target.value)}
                placeholder="Type or pick fabric (e.g. Dhanak, Marina, Linen)"
                autoComplete="off"
                className="w-full rounded-lg border border-[#D8D2C5] bg-white px-3 py-2 text-sm text-[#0B1F3A] outline-none focus:border-[#0B1F3A]"
              />
              <datalist id="admin-category-fabric-suggestions">
                {CATEGORY_FABRIC_SUGGESTIONS.map((fabric) => (
                  <option key={fabric} value={fabric} />
                ))}
              </datalist>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {FABRIC_TYPES.map((fabric) => {
                  const active = subFabric.trim().toLowerCase() === fabric.toLowerCase();
                  return (
                    <button
                      key={fabric}
                      type="button"
                      onClick={() => setSubFabric(fabric)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        active
                          ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                          : 'border-[#D8D2C5] bg-white text-[#0B1F3A] hover:bg-[#F8F7F3]'
                      }`}
                    >
                      {fabric}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">Description</label>
              <textarea
                rows={3}
                value={subDesc}
                onChange={(e) => setSubDesc(e.target.value)}
                placeholder="Soft and breathable fabrics for every season."
                className="w-full rounded-lg border border-[#D8D2C5] px-3.5 py-2 text-sm outline-none focus:border-[#0B1F3A]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#0B1F3A]">Thumbnail Image</label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D8D2C5] bg-[#F8F7F3]/60 px-4 py-4 text-center hover:border-[#0B1F3A]">
                <Upload className="mb-1 h-5 w-5 text-[#0B1F3A]" />
                <span className="text-xs font-medium text-[#0B1F3A]">
                  Click to upload or drag and drop
                </span>
                <span className="text-[11px] text-slate-500">JPG, PNG (Max 1MB)</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const dataUrl = await readFileAsDataUrl(file);
                    setSubThumb(dataUrl);
                  }}
                />
              </label>
              {subThumb && (
                <div className="relative h-20 w-32 overflow-hidden rounded-lg border border-[#E5E0D6]">
                  <img src={subThumb} alt="Thumbnail preview" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setSubThumb('')}
                    className="absolute right-1 top-1 rounded-full bg-black/70 p-0.5 text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2.5 border-t border-[#EFECE6] pt-4">
              <label className="flex items-center justify-between text-sm font-medium text-[#0B1F3A]">
                <span>Active</span>
                <input
                  type="checkbox"
                  checked={subActive}
                  onChange={(e) => setSubActive(e.target.checked)}
                  className="h-4 w-4 accent-[#0B1F3A]"
                />
              </label>
              <label className="flex items-center justify-between text-sm font-medium text-[#0B1F3A]">
                <span>Show in Menu</span>
                <input
                  type="checkbox"
                  checked={subShowMenu}
                  onChange={(e) => setSubShowMenu(e.target.checked)}
                  className="h-4 w-4 accent-[#0B1F3A]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#EFECE6] pt-4">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="rounded-lg border border-[#D8D2C5] bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleCreateSub(true)}
                className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-medium text-white hover:bg-[#132f55] disabled:opacity-50"
              >
                Save & Add Another
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleCreateSub(false)}
                className="rounded-lg bg-[#C9A227] px-4 py-2 text-sm font-semibold text-white hover:bg-[#b28d1b] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Sub-Category'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#E5E0D6] bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
                <span className="flex items-center gap-2 text-sm font-semibold text-[#0B1F3A]">
                  <Eye className="h-4 w-4 text-[#C9A227]" />
                  Live Preview
                </span>
                <span className="text-xs font-medium text-slate-500">
                  ← {selectedSubParent?.name || 'Category'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {existingSubs.slice(0, 3).map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-[#E5E0D6] bg-[#F8F7F3] p-2.5 text-center"
                  >
                    <div className="mb-2 h-24 w-full overflow-hidden rounded-lg bg-white">
                      {s.image_url ? (
                        <img src={s.image_url} alt={s.name} className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="text-xs font-semibold text-[#0B1F3A]">{s.name}</div>
                  </div>
                ))}

                <div className="rounded-xl border-2 border-[#C9A227] bg-[#F8F7F3] p-2.5 text-center">
                  <div className="mb-2 h-24 w-full overflow-hidden rounded-lg bg-white">
                    {subThumb ? (
                      <img
                        src={subThumb}
                        alt={subName || 'Draft sub-category'}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="text-xs font-bold text-[#0B1F3A]">
                    {subName || 'New Sub-Category'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveGroupSlug('all')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
              activeGroupSlug === 'all'
                ? 'bg-[#0B1F3A] text-white'
                : 'border border-[#E5E0D6] bg-white text-[#0B1F3A] hover:bg-[#F8F7F3]'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveGroupSlug(cat.slug)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                activeGroupSlug === cat.slug
                  ? 'bg-[#0B1F3A] text-white'
                  : 'border border-[#E5E0D6] bg-white text-[#0B1F3A] hover:bg-[#F8F7F3]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchCategories()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D6] bg-white px-3 py-2 text-sm font-medium text-[#0B1F3A] hover:bg-[#F8F7F3]"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => openAddSub()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B1F3A] bg-white px-3.5 py-2 text-sm font-semibold text-[#0B1F3A] hover:bg-[#F8F7F3]"
          >
            <Plus className="h-4 w-4" />
            Add Sub-Category
          </button>
          <button
            type="button"
            onClick={openAddMain}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#132f55]"
          >
            <Plus className="h-4 w-4" />
            Add Main Category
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
          <button type="button" onClick={() => void fetchCategories()} className="underline">
            Retry
          </button>
        </div>
      )}

      <div className="rounded-xl border border-[#E5E0D6] bg-white p-3 shadow-sm">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search main or sub-categories..."
            className="w-full rounded-lg border border-[#E5E0D6] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#0B1F3A]"
          />
        </div>
      </div>

      <div className="space-y-3">
                  {filteredCategories.length > 0 && (
            <div className="mb-3 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2.5">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={filteredCategories.length > 0 && filteredCategories.every((c) => selectedCategoryIds.includes(String(c.id)))}
                  onChange={() => toggleCategorySelectAll(filteredCategories.map((c) => String(c.id)))}
                  aria-label="Select all categories"
                />
                <span className="text-sm font-medium text-red-900">{selectedCategoryIds.length > 0 ? `${selectedCategoryIds.length} categories selected` : `Select all (${filteredCategories.length})`}</span>
              </div>
              {selectedCategoryIds.length > 0 && (
              <button
                type="button"
                disabled={bulkDeletingCategories}
                onClick={() => void handleBulkDeleteCategories(selectedCategoryIds)}
                className="rounded-lg bg-red-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {bulkDeletingCategories ? 'Deleting...' : `Delete Selected (${selectedCategoryIds.length})`}
              </button>
              )}
            </div>
          )}
{loading ? (
          <div className="rounded-xl border border-[#E5E0D6] bg-white p-8 text-center text-sm text-slate-500">
            Loading categories...
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="rounded-xl border border-[#E5E0D6] bg-white p-8 text-center text-sm text-slate-500">
            No categories match your filter.
          </div>
        ) : (
          filteredCategories.map((cat) => {
            const isExpanded = expandedIds[cat.id] ?? true;
            const subs = cat.subcategories || [];
            return (
              <div
                key={cat.id}
                className="overflow-hidden rounded-xl border border-[#E5E0D6] bg-white shadow-sm"
              >
                <div className="px-4 pt-3" onClick={(e) => e.stopPropagation()}><label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700"><input type="checkbox" checked={selectedCategoryIds.includes(String(cat.id))} onChange={() => toggleCategoryRow(String(cat.id))} aria-label="Select category" />Select</label></div>
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F8F7F3] px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedIds((prev) => ({ ...prev, [cat.id]: !isExpanded }))
                    }
                    className="flex items-center gap-2 text-left font-bold text-[#0B1F3A]"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-[#0B1F3A]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-[#0B1F3A]" />
                    )}
                    <span>{cat.name}</span>
                    <span className="rounded-full border border-[#E5E0D6] bg-white px-2 py-0.5 text-xs font-medium text-slate-600">
                      {subs.length} sub
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleToggleMainActive(cat)}
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        cat.is_active !== false
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {cat.is_active !== false ? 'Active' : 'Draft'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingMain({ ...cat })}
                      className="rounded-lg border border-[#E5E0D6] bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                      title="Edit Main Category"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteMain(cat)}
                      className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Delete Main Category"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="divide-y divide-[#F0ECE4]">
                    {subs.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-10 py-2 text-xs border-b border-slate-200/70">
                        <label className="inline-flex items-center gap-2 font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={subs.every((s) => selectedSubcategoryIds.includes(String(s.id)))}
                            onChange={() => toggleSubcategorySelectAll(subs.map((s) => String(s.id)))}
                            aria-label="Select all subcategories"
                          />
                          Select all subcategories ({subs.length})
                        </label>
                        {subs.some((s) => selectedSubcategoryIds.includes(String(s.id))) && (
                          <button
                            type="button"
                            disabled={bulkDeletingSubcategories}
                            onClick={() => {
                              const ids = subs
                                .map((s) => String(s.id))
                                .filter((id) => selectedSubcategoryIds.includes(id));
                              void handleBulkDeleteSubcategories(ids);
                            }}
                            className="rounded bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            {bulkDeletingSubcategories
                              ? 'Deleting...'
                              : `Delete Selected Subs (${subs.filter((s) => selectedSubcategoryIds.includes(String(s.id))).length})`}
                          </button>
                        )}
                      </div>
                    )}
                    {subs.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-10 py-2.5 text-sm"
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={selectedSubcategoryIds.includes(String(sub.id))}
                            onChange={() => toggleSubcategoryRow(String(sub.id))}
                            aria-label="Select subcategory"
                          />
                          <span className="h-1.5 w-1.5 rounded-full bg-[#C9A227]" />
                          <span className="font-medium text-[#0B1F3A]">{sub.name}</span>
                          <span className="font-mono text-xs text-slate-400">{sub.slug}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleToggleSubActive(sub)}
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              sub.is_active !== false
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-slate-100 text-slate-600'
                            }`}
                          >
                            {sub.is_active !== false ? 'Active' : 'Draft'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSub({ ...sub })}
                            className="rounded-lg border border-[#E5E0D6] bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                            title="Edit Sub-Category"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSub(sub)}
                            className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Delete Sub-Category"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    <div className="px-10 py-2.5">
                      <button
                        type="button"
                        onClick={() => openAddSub(cat.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] hover:text-[#C9A227]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Sub-Category
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {editingMain && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E5E0D6] bg-white p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B1F3A]">Edit Main Category</h3>
              <button type="button" onClick={() => setEditingMain(null)}>
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <input
              type="text"
              value={editingMain.name}
              onChange={(e) => setEditingMain({ ...editingMain, name: e.target.value })}
              className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={editingMain.slug}
              onChange={(e) => setEditingMain({ ...editingMain, slug: e.target.value })}
              className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 font-mono text-sm"
            />
            <textarea
              rows={2}
              value={editingMain.description || ''}
              onChange={(e) => setEditingMain({ ...editingMain, description: e.target.value })}
              className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMain(null)}
                className="rounded-lg border border-[#D8D2C5] px-3 py-1.5 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveEditMain()}
                className="rounded-lg bg-[#0B1F3A] px-4 py-1.5 text-sm font-semibold text-white"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {editingSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E5E0D6] bg-white p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B1F3A]">Edit Sub-Category</h3>
              <button type="button" onClick={() => setEditingSub(null)}>
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <select
              value={editingSub.category_id}
              onChange={(e) =>
                setEditingSub({ ...editingSub, category_id: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={editingSub.name}
              onChange={(e) => setEditingSub({ ...editingSub, name: e.target.value })}
              className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={editingSub.slug}
              onChange={(e) => setEditingSub({ ...editingSub, slug: e.target.value })}
              className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 font-mono text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSub(null)}
                className="rounded-lg border border-[#D8D2C5] px-3 py-1.5 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveEditSub()}
                className="rounded-lg bg-[#0B1F3A] px-4 py-1.5 text-sm font-semibold text-white"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}