import React, { useEffect, useMemo, useState } from 'react';
import AdminDescriptionBuilder from "../AdminDescriptionBuilder";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

export interface AdminSubcategoryOption {
  id: number;
  category_id: number;
  name: string;
  slug: string;
}

export interface AdminCategoryOption {
  id: number;
  name: string;
  slug: string;
  subcategories?: AdminSubcategoryOption[];
}

export interface AdminProductItem {
  id: number;
  name: string;
  slug: string;
  sku: string;
  description?: string;
  fabric_type?: string;
  fabric_details?: string;
  category_id: number;
  subcategory_id?: number | null;
  category_name?: string;
  subcategory_name?: string;
  price: number;
  discount_price?: number | null;
  colors?: string[];
  sizes?: string[];
  images?: string[];
  stock_quantity: number;
  status: 'active' | 'draft' | 'out_of_stock';
  is_featured?: boolean;
  is_new_arrival?: boolean;
  free_shipping?: boolean;
}

type Mode = 'list' | 'form';

const COMMON_FABRIC_OPTIONS = [
  'Lawn',
  'Cambric',
  'Chiffon',
  'Khaddar',
  'Silk',
  'Dhanak',
  'Marina',
  'Linen',
  'Organza',
  'Velvet',
  'Karandi',
  'Viscose',
  'Cotton',
  'Jacquard',
  'Boski',
  'Wash & Wear',
  'Embroidered Lawn',
  'Digital Printed Fabric',
] as const;
const SUIT_TYPES = [
  '3-Piece Unstitched',
  '2-Piece Unstitched',
  '3-Piece Stitched',
  '2-Piece Stitched',
  'Kurta / Shalwar',
] as const;
const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL'] as const;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function parseJsonSafe(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    const trimmed = text.trim();
    throw new Error(
      trimmed.startsWith('<')
        ? `Server returned HTML (${res.status}) instead of JSON`
        : (trimmed || `Request failed (${res.status})`)
    );
  }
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
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

function formatPKR(amount: number): string {
  return `PKR ${Math.round(Number(amount) || 0).toLocaleString()}`;
}

export default function ProductsManagement() {
  const [products, setProducts] = useState<AdminProductItem[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [bulkDeletingProducts, setBulkDeletingProducts] = useState(false);

  const toggleProductSelectAll = (ids: string[]) => {
    setSelectedProductIds((prev) =>
      ids.length > 0 && ids.every((id) => prev.includes(id)) ? [] : ids
    );
  };

  const toggleProductRow = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkDeleteProduct = async (ids: string[]) => {
    if (!ids.length || bulkDeletingProducts) return;
    if (!confirm(`Delete ${ids.length} selected products?`)) return;
    setBulkDeletingProducts(true);
    try {
      const results = await Promise.allSettled(
        ids.map(async (id) => {
          const res = await fetch(`/api/admin/products/${id}`, {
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
      setSelectedProductIds(failed);
      await loadData();
      showToast(failed.length === 0 ? `Deleted ${ok} products` : `Deleted ${ok} products, ${failed.length} failed`);
    } finally {
      setBulkDeletingProducts(false);
    }
  };

  const [categories, setCategories] = useState<AdminCategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [mode, setMode] = useState<Mode>('list');
  const [editingId, setEditingId] = useState<number | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft' | 'out_of_stock'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [description, setDescription] = useState('');

  const [categoryId, setCategoryId] = useState<number>(0);
  const [subcategoryId, setSubcategoryId] = useState<number>(0);
  const [fabricType, setFabricType] = useState<string>('Lawn');
  const [suitType, setSuitType] = useState<string>('3-Piece Unstitched');
  const [sizes, setSizes] = useState<string[]>(['S']);
  const [colors, setColors] = useState<string[]>([]);
  const [variantStock, setVariantStock] = useState<number>(100);

  const [price, setPrice] = useState<string>('8500');
  const [discountPrice, setDiscountPrice] = useState<string>('6999');
  const [stockQuantity, setStockQuantity] = useState<string>('100');
  const [lowStockAlert, setLowStockAlert] = useState<string>('10');
  const [status, setStatus] = useState<'active' | 'draft' | 'out_of_stock'>('active');

  const [images, setImages] = useState<string[]>([]);
  const [altText, setAltText] = useState('');

  const [isActiveToggle, setIsActiveToggle] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [codEligible, setCodEligible] = useState(true);
  const [freeShipping, setFreeShipping] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [prodsRes, catsRes] = await Promise.all([
        fetch('/api/admin/products', { headers: getAuthHeaders() }),
        fetch('/api/admin/categories', { headers: getAuthHeaders() }),
      ]);
      const prodsData = await prodsRes.json();
      const catsData = await catsRes.json();
      if (!prodsRes.ok) throw new Error(prodsData?.error || 'Failed to load products');
      if (!catsRes.ok) throw new Error(catsData?.error || 'Failed to load categories');

      const pList: AdminProductItem[] = Array.isArray(prodsData)
        ? prodsData
        : Array.isArray(prodsData?.products)
          ? prodsData.products
          : [];
      const cList: AdminCategoryOption[] = Array.isArray(catsData)
        ? catsData
        : Array.isArray(catsData?.categories)
          ? catsData.categories
          : [];

      setProducts(pList);
      setCategories(cList);
      if (cList.length > 0 && !categoryId) {
        const firstCat = cList[0];
        setCategoryId(firstCat.id);
        setSubcategoryId(firstCat.subcategories?.[0]?.id || 0);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const availableSubcategories = useMemo(() => {
    const cat = categories.find((c) => c.id === categoryId);
    return cat?.subcategories || [];
  }, [categories, categoryId]);

  const openAddForm = () => {
    const firstCat = categories[0];
    setEditingId(null);
    setName('');
    setSku('');
    setSlug('');
    setSlugManual(false);
    setDescription('');
    setCategoryId(firstCat?.id || 0);
    setSubcategoryId(firstCat?.subcategories?.[0]?.id || 0);
    setFabricType('Lawn');
    setSuitType('3-Piece Unstitched');
    setSizes(['S']);
    setColors([]);
    setVariantStock(100);
    setPrice('8500');
    setDiscountPrice('6999');
    setStockQuantity('100');
    setLowStockAlert('10');
    setStatus('active');
    setImages([]);
    setAltText('');
    setIsActiveToggle(true);
    setIsFeatured(false);
    setIsNewArrival(true);
    setCodEligible(true);
    setFreeShipping(false);
    setMode('form');
  };

  const openEditForm = (product: AdminProductItem) => {
    setEditingId(product.id);
    setName(product.name || '');
    setSku(product.sku || '');
    setSlug(product.slug || slugify(product.name || ''));
    setSlugManual(true);
    setDescription(product.description || '');
    setCategoryId(product.category_id || categories[0]?.id || 0);
    setSubcategoryId(product.subcategory_id || 0);
    setFabricType(product.fabric_type || 'Lawn');
    setSuitType(product.fabric_details || '3-Piece Unstitched');
    setSizes(Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes : ['S']);
    setColors(Array.isArray(product.colors) ? product.colors : []);
    setVariantStock(Number(product.stock_quantity ?? 0));
    setPrice(String(product.price ?? 0));
    setDiscountPrice(product.discount_price != null ? String(product.discount_price) : '');
    setStockQuantity(String(product.stock_quantity ?? 0));
    setLowStockAlert('10');
    setStatus(product.status || 'active');
    setImages(Array.isArray(product.images) ? product.images : []);
    setAltText(product.name || '');
    setIsActiveToggle(product.status !== 'draft');
    setIsFeatured(Boolean(product.is_featured));
    setIsNewArrival(Boolean(product.is_new_arrival));
    setFreeShipping(Boolean(product.free_shipping));
    setCodEligible(true);
    setMode('form');
  };

  const toggleSize = (size: string) => {
    setSizes((prev) => (prev.includes(size) ? prev.filter((item) => item !== size) : [...prev, size]));
  };

  const uploadSingleImage = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);
    const token = localStorage.getItem('token') || localStorage.getItem('auth_token') || '';
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    const text = await res.text();
    let data: { url?: string; error?: string } = {};
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Upload failed (${res.status})`);
    }
    if (!res.ok || !data.url || !data.url.startsWith('https://')) {
      throw new Error(data.error || 'Image upload failed');
    }
    return data.url;
  };

  const handleUploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const uploaded: string[] = [];
    for (const file of Array.from(files)) {
      if (images.length + uploaded.length >= 8) break;
      if (!file.type.startsWith('image/')) continue;
      if (file.size > 5 * 1024 * 1024) {
        alert(`${file.name} 5MB se bari hai; choti image select karein.`);
        continue;
      }
      const url = await uploadSingleImage(file);
      uploaded.push(url);
    }
    if (uploaded.length > 0) {
      setImages((prev) => [...prev, ...uploaded].slice(0, 8));
    }
  };

  const setCoverImage = (idx: number) => {
    setImages((prev) => {
      if (idx <= 0 || idx >= prev.length) return prev;
      const next = [...prev];
      const [picked] = next.splice(idx, 1);
      next.unshift(picked);
      return next;
    });
  };

  const handleSaveProduct = async (overrideStatus?: 'draft') => {
    const finalStatus: 'active' | 'draft' | 'out_of_stock' =
      overrideStatus === 'draft'
        ? 'draft'
        : !isActiveToggle
          ? 'draft'
          : status;

    const parsedPrice = Number(price);
    const parsedStock = Number(stockQuantity);
    if (!name.trim() || !sku.trim() || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      alert('Product Name, SKU, and valid Price (PKR) are required.');
      return;
    }
    if (!categoryId) {
      alert('Please select a Main Category.');
      return;
    }

    setSaving(true);
    try {
      const hasBase64 = images.some((img) => typeof img === 'string' && img.startsWith('data:'));
      if (hasBase64) {
        alert('Purani base64 image lagi hai ? pehle image remove karke dobara upload karein.');
        setSaving(false);
        return;
      }
      const payload = {
        name: name.trim(),
        slug: slugify(slug || name),
        sku: sku.trim().toUpperCase(),
        description: description.trim(),
        fabric_type: fabricType.trim(),
        fabric_details: [suitType, codEligible ? 'COD Eligible' : ''].filter(Boolean).join(' • '),
        category_id: Number(categoryId),
        subcategory_id: subcategoryId ? Number(subcategoryId) : null,
        price: parsedPrice,
        discount_price:
          discountPrice.trim() !== '' && !Number.isNaN(Number(discountPrice))
            ? Number(discountPrice)
            : null,
        colors,
        sizes,
        images,
        stock_quantity: finalStatus === 'out_of_stock' ? 0 : Math.max(0, Number.isNaN(parsedStock) ? 0 : parsedStock),
        status: finalStatus,
        is_featured: isFeatured,
        is_new_arrival: isNewArrival,
        free_shipping: freeShipping,
      };

      const url = editingId ? `/api/admin/products/${editingId}` : '/api/admin/products';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Failed to save product');

      await loadData();
      showToast(editingId ? 'Product updated' : 'Product saved');
      setMode('list');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not save product');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (product: AdminProductItem) => {
    const nextStatus = product.status === 'active' ? 'draft' : 'active';
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, { method: 'PUT', credentials: 'include', headers: getAuthHeaders(),
        body: JSON.stringify({
          ...product,
          status: nextStatus,
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Status update failed');
      await loadData();
      showToast(`Marked as ${nextStatus}`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not update status');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product: AdminProductItem) => {
    if (!confirm(`Delete "${product.name}" (${product.sku})?`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, { method: 'DELETE', credentials: 'include', headers: getAuthHeaders(),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Delete failed');
      await loadData();
      showToast('Product deleted');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Could not delete product');
    } finally {
      setSaving(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((product) => {
      if (statusFilter !== 'all' && product.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && String(product.category_id) !== categoryFilter) return false;
      if (!q) return true;
      return (
        (product.name || '').toLowerCase().includes(q) ||
        (product.sku || '').toLowerCase().includes(q) ||
        (product.category_name || '').toLowerCase().includes(q)
      );
    });
  }, [products, search, statusFilter, categoryFilter]);

  if (mode === 'form') {
    const coverImg = images[0] || '';
    const numericPrice = Number(price) || 0;
    const numericDiscount = discountPrice.trim() ? Number(discountPrice) : null;
    const numericStock = Number(stockQuantity) || 0;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E0D6] bg-white px-5 py-3.5 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setMode('list')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D2C5] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-[#F8F7F3]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Products
            </button>
            <div className="text-sm text-slate-500">
              <span>Products</span>
              <span className="mx-2">&gt;</span>
              <span className="font-bold text-[#0B1F3A]">
                {editingId ? 'Edit Product' : 'Add Product'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveProduct('draft')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B1F3A] bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-[#F8F7F3] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Save Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveProduct()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132f55] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingId ? 'Update Product' : 'Publish Product'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <div className="space-y-4 rounded-xl border border-[#E5E0D6] bg-white p-5 shadow-sm">
              <h3 className="border-l-4 border-[#C9A227] pl-3 text-base font-bold text-[#0B1F3A]">
                1. Basic Details
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                    Product Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!slugManual) setSlug(slugify(e.target.value));
                      if (!altText) setAltText(e.target.value);
                    }}
                    placeholder="Premium Unstitched Lawn Suit"
                    className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                    SKU <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value.toUpperCase())}
                    placeholder="TRS-WOM-001"
                    className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 font-mono text-sm outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                    Slug <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlugManual(true);
                      setSlug(slugify(e.target.value));
                    }}
                    placeholder="premium-unstitched-lawn-suit"
                    className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 font-mono text-sm outline-none focus:border-[#0B1F3A]"
                  />
                </div>
              </div>
              <div>
                <AdminDescriptionBuilder
                  value={description}
                  onChange={(nextDesc) => setDescription(nextDesc)}
                />
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-[#E5E0D6] bg-white p-5 shadow-sm">
              <h3 className="border-l-4 border-[#C9A227] pl-3 text-base font-bold text-[#0B1F3A]">
                2. Category & Textile Attributes
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                    Main Category <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => {
                      const nextCatId = Number(e.target.value);
                      setCategoryId(nextCatId);
                      const catObj = categories.find((c) => c.id === nextCatId);
                      setSubcategoryId(catObj?.subcategories?.[0]?.id || 0);
                    }}
                    className="w-full rounded-lg border border-[#D8D2C5] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B1F3A]"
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
                    Sub-Category <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <select
                    value={subcategoryId}
                    onChange={(e) => setSubcategoryId(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#D8D2C5] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B1F3A]"
                  >
                    <option value={0}>None (Main Category only)</option>
                    {availableSubcategories.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="relative">
                  <label
                    htmlFor="admin-fabric-type-input"
                    className="mb-1.5 block text-xs font-semibold text-[#0B1F3A]"
                  >
                    Fabric Type
                  </label>
                  <input
                    id="admin-fabric-type-input"
                    type="text"
                    list="admin-fabric-type-suggestions"
                    value={fabricType}
                    onChange={(e) => setFabricType(e.target.value)}
                    placeholder="Type or pick fabric (e.g. Dhanak, Marina, Linen)"
                    autoComplete="off"
                    className="w-full rounded-lg border border-[#D8D2C5] bg-white px-3 py-2 text-sm text-[#0B1F3A] outline-none focus:border-[#0B1F3A]"
                  />
                  <datalist id="admin-fabric-type-suggestions">
                    {Array.from(
                      new Set([
                        ...COMMON_FABRIC_OPTIONS,
                        ...products.map((p) => (p.fabric_type || '').trim()).filter(Boolean),
                      ])
                    )
                      .filter((item) =>
                        !fabricType.trim()
                          ? true
                          : item.toLowerCase().includes(fabricType.trim().toLowerCase())
                      )
                      .map((fabric) => (
                        <option key={fabric} value={fabric} />
                      ))}
                  </datalist>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                    Suit Type
                  </label>
                  <select
                    value={suitType}
                    onChange={(e) => setSuitType(e.target.value)}
                    className="w-full rounded-lg border border-[#D8D2C5] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B1F3A]"
                  >
                    {SUIT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0B1F3A]">
                    Sizes / Variants
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {SIZE_OPTIONS.map((size) => {
                      const active = sizes.includes(size);
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => toggleSize(size)}
                          className={`h-9 w-9 rounded-full border text-xs font-bold ${
                            active
                              ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                              : 'border-[#D8D2C5] bg-white text-[#0B1F3A] hover:bg-[#F8F7F3]'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                    Stock (per variant)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={variantStock}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVariantStock(val);
                      setStockQuantity(String(val));
                    }}
                    className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm outline-none focus:border-[#0B1F3A]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-[#E5E0D6] bg-white p-5 shadow-sm">
              <h3 className="border-l-4 border-[#C9A227] pl-3 text-base font-bold text-[#0B1F3A]">
                3. Pricing & Inventory
              </h3>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                    Price (PKR) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                    Discount Price
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                    Low Stock %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={lowStockAlert}
                    onChange={(e) => setLowStockAlert(e.target.value)}
                    className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm outline-none focus:border-[#0B1F3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">Status</label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'active' | 'draft' | 'out_of_stock')
                    }
                    className="w-full rounded-lg border border-[#D8D2C5] bg-white px-3 py-2 text-sm outline-none focus:border-[#0B1F3A]"
                  >
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-[#E5E0D6] bg-white p-5 shadow-sm">
              <h3 className="border-l-4 border-[#C9A227] pl-3 text-base font-bold text-[#0B1F3A]">
                4. Product Media
              </h3>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D8D2C5] bg-[#F8F7F3]/60 px-4 py-6 text-center hover:border-[#0B1F3A]">
                <Upload className="mb-1.5 h-6 w-6 text-[#0B1F3A]" />
                <span className="text-sm font-semibold text-[#0B1F3A]">
                  Drag and drop images here or click to upload
                </span>
                <span className="text-xs text-slate-500">JPG, PNG, WebP (Max 8 images)</span>
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => void handleUploadImages(e.target.files)}
                />
              </label>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="flex flex-wrap gap-3 md:col-span-8">
                  {images.map((img, idx) => (
                    <div
                      key={idx}
                      className="relative h-24 w-24 overflow-hidden rounded-lg border border-[#D8D2C5] bg-[#F8F7F3]"
                    >
                      <img src={img} alt={altText || name || 'Product'} className="h-full w-full object-cover" />
                      {idx === 0 ? (
                        <span className="absolute left-1 top-1 rounded bg-[#C9A227] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Cover
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCoverImage(idx)}
                          className="absolute bottom-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] text-white"
                        >
                          Set Cover
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute right-1 top-1 rounded-full bg-black/75 p-0.5 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="md:col-span-4">
                  <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                    Alt Text
                  </label>
                  <input
                    type="text"
                    value={altText}
                    onChange={(e) => setAltText(e.target.value)}
                    placeholder="Premium Lawn Suit"
                    className="w-full rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm outline-none focus:border-[#0B1F3A]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-4">
            <div className="space-y-3 rounded-xl border border-[#E5E0D6] bg-white p-5 shadow-sm">
              <h3 className="flex items-center gap-2 border-l-4 border-[#C9A227] pl-3 text-base font-bold text-[#0B1F3A]">
                <Eye className="h-4 w-4 text-[#C9A227]" />
                Live Storefront Preview
              </h3>
              <div className="overflow-hidden rounded-xl border border-[#E5E0D6] bg-[#F8F7F3]">
                <div className="flex items-center justify-between border-b border-[#E5E0D6] bg-white px-3.5 py-2">
                  <span className="text-[11px] font-bold tracking-[0.18em] text-[#0B1F3A]">
                    TRS TEXTILE
                  </span>
                  <span className="text-[10px] text-slate-500">{fabricType}</span>
                </div>
                <div className="h-52 w-full bg-[#EFECE6]">
                  {coverImg ? (
                    <img
                      src={coverImg}
                      alt={altText || name || 'Preview'}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="space-y-2 p-4">
                  <div className="text-base font-bold text-[#0B1F3A]">
                    {name || 'Premium Unstitched Lawn Suit'}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-base font-extrabold text-[#0B1F3A]">
                      {formatPKR(numericDiscount ?? numericPrice)}
                    </span>
                    {numericDiscount != null && numericDiscount > 0 && (
                      <span className="text-xs text-slate-400 line-through">
                        {formatPKR(numericPrice)}
                      </span>
                    )}
                  </div>
                  <div>
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        numericStock > 0
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                    >
                      {numericStock > 0 ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] py-2.5 text-xs font-semibold text-white"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-[#E5E0D6] bg-white p-5 shadow-sm">
              <h3 className="border-l-4 border-[#C9A227] pl-3 text-base font-bold text-[#0B1F3A]">
                Visibility Settings
              </h3>
              {[
                { label: 'Active', val: isActiveToggle, set: setIsActiveToggle },
                { label: 'Featured', val: isFeatured, set: setIsFeatured },
                { label: 'New Arrival', val: isNewArrival, set: setIsNewArrival },
                { label: 'COD Eligible', val: codEligible, set: setCodEligible },
              ].map((row) => (
                <label
                  key={row.label}
                  className="flex items-center justify-between py-1 text-sm font-medium text-[#0B1F3A]"
                >
                  <span>{row.label}</span>
                  <input
                    type="checkbox"
                    checked={row.val}
                    onChange={(e) => row.set(e.target.checked)}
                    className="h-4 w-4 accent-[#0B1F3A]"
                  />
                </label>
              ))}
              <label className="mt-2 flex items-center gap-2.5 rounded-lg border border-[#D8D2C5] bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={freeShipping}
                  onChange={(e) => setFreeShipping(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D8D2C5] accent-[#0B1F3A]"
                />
                <span>Free Delivery</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-[#E5E0D6] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product or SKU..."
              className="rounded-lg border border-[#D8D2C5] py-1.5 pl-9 pr-3 text-sm outline-none focus:border-[#0B1F3A]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-[#D8D2C5] bg-white px-3 py-1.5 text-sm outline-none focus:border-[#0B1F3A]"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'active' | 'draft' | 'out_of_stock')
            }
            className="rounded-lg border border-[#D8D2C5] bg-white px-3 py-1.5 text-sm outline-none focus:border-[#0B1F3A]"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D2C5] bg-white px-3 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-[#F8F7F3]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132f55]"
          >
            <Plus className="h-4 w-4" />
            Add New Product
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
          <button type="button" onClick={() => void loadData()} className="underline">
            Retry
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-[#E5E0D6] bg-white shadow-sm">
        {selectedProductIds.length > 0 && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2.5">
          <span className="text-sm font-medium text-red-900">{selectedProductIds.length} products selected</span>
          <button type="button" disabled={bulkDeletingProducts} onClick={() => void handleBulkDeleteProduct(selectedProductIds)} className="rounded-lg bg-red-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
            {bulkDeletingProducts ? 'Deleting...' : `Delete Selected (${selectedProductIds.length})`}
          </button>
        </div>
      )}
      <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E0D6] bg-[#F8F7F3] text-xs uppercase text-[#0B1F3A]/75">
            <tr>
                <th className="px-3 py-3 w-10"><input type="checkbox" checked={filteredProducts.length > 0 && filteredProducts.every((item) => selectedProductIds.includes(String(item.id)))} onChange={() => toggleProductSelectAll(filteredProducts.map((item) => String(item.id)))} aria-label="Select all products" /></th>
              <th className="px-4 py-3">Product Title</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Loading products...
                </td>
              </tr>
            ) : filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No products found.
                </td>
              </tr>
            ) : (
              filteredProducts.map((product) => {
                const img = Array.isArray(product.images) ? product.images[0] : '';
                const inStock =
                  Number(product.stock_quantity || 0) > 0 && product.status !== 'out_of_stock';
                return (
                  <tr key={product.id} className="hover:bg-[#F8F7F3]/60">
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={selectedProductIds.includes(String(product.id))} onChange={() => toggleProductRow(String(product.id))} aria-label="Select product" /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[#E5E0D6] bg-[#F8F7F3]">
                          {img ? (
                            <img
                              src={img}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div>
                          <div className="font-semibold text-[#0B1F3A]">{product.name}</div>
                          <div className="font-mono text-xs text-slate-400">{product.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {product.category_name || product.category_id}
                      {product.subcategory_name ? ` • ${product.subcategory_name}` : ''}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0B1F3A]">
                      {formatPKR(product.discount_price ?? product.price)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          inStock
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-rose-200 bg-rose-50 text-rose-700'
                        }`}
                      >
                        {inStock ? 'In stock' : 'Out of stock'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleToggleStatus(product)}
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          product.status === 'active'
                            ? 'border-[#0B1F3A]/20 bg-[#0B1F3A] text-white'
                            : 'border-slate-200 bg-slate-100 text-slate-700'
                        }`}
                      >
                        {product.status === 'active' ? 'Active' : product.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditForm(product)}
                          className="rounded-lg border border-[#E5E0D6] bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                          title="Edit Product"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(product)}
                          className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Delete Product"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}