import { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, X, LayoutGrid, Columns3, Columns2, Search } from 'lucide-react';
import { apiRequest } from '../api';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';

interface CatalogPageProps {
  mode?: 'all' | 'category' | 'new-arrivals' | 'featured' | 'sale';
}

export function CatalogPage({ mode = 'all' }: CatalogPageProps) {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { storefront } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [fabrics, setFabrics] = useState<string[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [gridCols, setGridCols] = useState<2 | 3 | 4>(3);

  const selectedCategorySlug = mode === 'category' ? slug || '' : searchParams.get('category') || '';
  const selectedSubcategory = searchParams.get('subcategory') || '';
  const selectedFabric = searchParams.get('fabric') || '';
  const selectedBrand = searchParams.get('brand') || '';
  const searchQuery = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStockOnly = searchParams.get('inStock') === 'true';
  const currentPage = Math.max(1, Number(searchParams.get('page') || 1));

  const [localSearch, setLocalSearch] = useState(searchQuery);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  const categories = storefront?.categories || [];
  const brands = storefront?.brands || [];
  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === selectedCategorySlug),
    [categories, selectedCategorySlug]
  );

  const availableSubcategories = useMemo(() => {
    if (activeCategory) return activeCategory.subcategories;
    return categories.flatMap((c) => c.subcategories);
  }, [activeCategory, categories]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (selectedCategorySlug) params.set('category', selectedCategorySlug);
        if (selectedSubcategory) params.set('subcategory', selectedSubcategory);
        if (selectedFabric) params.set('fabric', selectedFabric);
        if (selectedBrand) params.set('brand', selectedBrand);
        if (searchQuery) params.set('search', searchQuery);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (inStockOnly) params.set('inStock', 'true');
        if (sort) params.set('sort', sort);
        if (mode === 'new-arrivals') params.set('newArrival', 'true');
        if (mode === 'featured') params.set('featured', 'true');
        if (mode === 'sale') params.set('onSale', 'true');
        params.set('page', String(currentPage));
        params.set('limit', '12');

        const data = await apiRequest<{
          products: Product[];
          fabrics: string[];
          total: number;
          totalPages: number;
        }>(`/api/products?${params.toString()}`);
        if (!cancelled) {
          setProducts(data.products);
          setFabrics(data.fabrics);
          setTotalCount(data.total ?? data.products.length);
          setTotalPages(data.totalPages ?? 1);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load products.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [
    mode,
    selectedCategorySlug,
    selectedSubcategory,
    selectedFabric,
    selectedBrand,
    searchQuery,
    minPrice,
    maxPrice,
    inStockOnly,
    sort,
    currentPage,
  ]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchParams({});
    setLocalSearch('');
  };

  const pageTitle =
    mode === 'category' && activeCategory
      ? `${activeCategory.name} Collection`
      : mode === 'new-arrivals'
        ? 'New Arrivals'
        : mode === 'featured'
          ? 'Featured Collections'
          : mode === 'sale'
            ? 'Sale & Promotions'
            : searchQuery
              ? `Search Results for "${searchQuery}"`
              : 'All Products';

  const pageSubtitle =
    mode === 'category' && activeCategory
      ? activeCategory.description
      : mode === 'new-arrivals'
        ? 'Freshly loomed seasonal releases across Men’s, Women’s, and Kids’ collections.'
        : mode === 'featured'
          ? 'Handpicked signature Boski, embroidered lawn, winter Khaddar, and royal festive ensembles.'
          : mode === 'sale'
            ? 'Exclusive limited-time savings on authentic TRS Textiles fabrics.'
            : 'Explore our complete collection of unstitched fabrics and tailored seasonal apparel.';

  const activeFilterCount = [
    selectedSubcategory,
    selectedFabric,
    selectedBrand,
    minPrice,
    maxPrice,
    inStockOnly ? '1' : '',
    searchQuery,
  ].filter(Boolean).length;

  const FilterPanel = (
    <div className="space-y-6">
      {/* Search within catalog */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B1F3A]/60 mb-2">
          Search Catalog
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParam('search', localSearch.trim());
          }}
          className="flex"
        >
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Fabric, name, SKU..."
            className="flex-1 min-w-0 px-3 py-2 bg-white border border-[#E5E0D6] text-sm focus:outline-none focus:border-[#0B1F3A]"
          />
          <button
            type="submit"
            aria-label="Apply search"
            className="px-3 bg-[#0B1F3A] text-white cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Main Category Selector (when not locked to category page) */}
      {mode !== 'category' && (
        <div className="pt-5 border-t border-[#E5E0D6]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1F3A]/60 mb-2.5">
            Department
          </p>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.delete('category');
                next.delete('subcategory');
                setSearchParams(next);
              }}
              className={`block w-full text-left text-sm py-1 cursor-pointer ${
                !selectedCategorySlug ? 'font-semibold text-[#A68218]' : 'text-[#0B1F3A]/80 hover:text-[#0B1F3A]'
              }`}
            >
              All Departments
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.set('category', cat.slug);
                  next.delete('subcategory');
                  setSearchParams(next);
                }}
                className={`block w-full text-left text-sm py-1 cursor-pointer ${
                  selectedCategorySlug === cat.slug
                    ? 'font-semibold text-[#A68218]'
                    : 'text-[#0B1F3A]/80 hover:text-[#0B1F3A]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Subcategories */}
      <div className="pt-5 border-t border-[#E5E0D6]">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1F3A]/60 mb-2.5">
          {activeCategory ? `${activeCategory.name} Subcategories` : 'Fabric Subcategories'}
        </p>
        <div className="max-h-64 overflow-y-auto pr-1 space-y-1">
          <button
            type="button"
            onClick={() => updateParam('subcategory', '')}
            className={`block w-full text-left text-sm py-1 cursor-pointer ${
              !selectedSubcategory ? 'font-semibold text-[#A68218]' : 'text-[#0B1F3A]/80 hover:text-[#0B1F3A]'
            }`}
          >
            All Subcategories
          </button>
          {availableSubcategories.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => updateParam('subcategory', sub.slug)}
              className={`flex items-center justify-between w-full text-left text-sm py-1 cursor-pointer ${
                selectedSubcategory === sub.slug
                  ? 'font-semibold text-[#A68218]'
                  : 'text-[#0B1F3A]/80 hover:text-[#0B1F3A]'
              }`}
            >
              <span className="truncate">{sub.name}</span>
              <span className="text-xs text-[#0B1F3A]/40 tabular-nums">{sub.product_count ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Fabric Type */}
      {fabrics.length > 0 && (
        <div className="pt-5 border-t border-[#E5E0D6]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1F3A]/60 mb-2.5">
            Fabric Type
          </p>
          <select
            value={selectedFabric}
            onChange={(e) => updateParam('fabric', e.target.value)}
            className="w-full px-3 py-2 bg-white border border-[#E5E0D6] text-sm text-[#0B1F3A]"
          >
            <option value="">All Fabrics</option>
            {fabrics.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Brand */}
      {brands.length > 0 && (
        <div className="pt-5 border-t border-[#E5E0D6]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1F3A]/60 mb-2.5">
            House Line
          </p>
          <select
            value={selectedBrand}
            onChange={(e) => updateParam('brand', e.target.value)}
            className="w-full px-3 py-2 bg-white border border-[#E5E0D6] text-sm text-[#0B1F3A]"
          >
            <option value="">All Lines</option>
            {brands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Price Range */}
      <div className="pt-5 border-t border-[#E5E0D6]">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1F3A]/60 mb-2.5">
          Price Range (PKR)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min Rs."
            value={minPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="px-2.5 py-2 bg-white border border-[#E5E0D6] text-sm tabular-nums"
          />
          <input
            type="number"
            min={0}
            placeholder="Max Rs."
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="px-2.5 py-2 bg-white border border-[#E5E0D6] text-sm tabular-nums"
          />
        </div>
      </div>

      {/* Availability */}
      <div className="pt-5 border-t border-[#E5E0D6]">
        <label className="flex items-center gap-2.5 text-sm text-[#0B1F3A] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
            className="w-4 h-4 accent-[#0B1F3A]"
          />
          In stock items only
        </label>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full py-2.5 border border-[#0B1F3A] text-xs font-medium text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white transition-colors cursor-pointer"
        >
          Reset All Filters
        </button>
      )}
    </div>
  );

  return (
    <div>
      {/* Editorial Category Banner */}
      <section className="bg-[#0B1F3A] text-white border-b border-[#C9A227]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="text-xs text-white/60 mb-3 flex items-center gap-2">
            <Link to="/" className="hover:text-[#C9A227]">Home</Link>
            <span>/</span>
            <span className="text-[#C9A227]">{pageTitle}</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mb-2">
            {pageTitle}
          </h1>
          <p className="text-sm sm:text-base text-white/75 max-w-2xl">{pageSubtitle}</p>

          {/* Dynamic Subcategory Quick Bar with Unique Fabric Swatch Pictures */}
          {mode === 'category' && activeCategory && activeCategory.subcategories.length > 0 && (
            <div className="mt-6 pt-5 border-t border-white/15 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => updateParam('subcategory', '')}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  !selectedSubcategory
                    ? 'bg-[#C9A227] text-[#0B1F3A]'
                    : 'bg-white/10 text-white/85 hover:bg-white/20'
                }`}
              >
                {activeCategory.image_url && (
                  <img
                    src={activeCategory.image_url}
                    alt={activeCategory.name}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover border border-white/30 shrink-0"
                  />
                )}
                <span>All {activeCategory.name}</span>
              </button>
              {activeCategory.subcategories.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => updateParam('subcategory', sub.slug)}
                  className={`inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    selectedSubcategory === sub.slug
                      ? 'bg-[#C9A227] text-[#0B1F3A]'
                      : 'bg-white/10 text-white/85 hover:bg-white/20'
                  }`}
                >
                  {sub.image_url && (
                    <img
                      src={sub.image_url}
                      alt={sub.name}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-full object-cover border border-white/30 shrink-0"
                    />
                  )}
                  <span>{sub.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Catalog Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-white border border-[#E5E0D6] p-6 sticky top-24">{FilterPanel}</div>
        </aside>

        {/* Product Grid Area */}
        <div className="lg:col-span-9">
          {/* Toolbar */}
          <div className="bg-white border border-[#E5E0D6] px-4 py-3 mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 px-3 py-1.5 border border-[#E5E0D6] text-xs font-medium text-[#0B1F3A]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
              <p className="text-sm text-[#0B1F3A]/70 tabular-nums">
                Showing <strong className="text-[#0B1F3A]">{products.length}</strong> of{' '}
                <strong className="text-[#0B1F3A]">{totalCount}</strong> article
                {totalCount === 1 ? '' : 's'}
              </p>
            </div>

            <div className="flex items-center gap-4">
              {/* Grid Density Switcher (Inspired by Sabri Textile) */}
              <div className="hidden md:inline-flex items-center border border-[#E5E0D6] p-0.5">
                <button
                  type="button"
                  onClick={() => setGridCols(2)}
                  aria-label="2-column grid"
                  className={`p-1.5 cursor-pointer ${
                    gridCols === 2 ? 'bg-[#0B1F3A] text-white' : 'text-[#0B1F3A]/60 hover:text-[#0B1F3A]'
                  }`}
                >
                  <Columns2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setGridCols(3)}
                  aria-label="3-column grid"
                  className={`p-1.5 cursor-pointer ${
                    gridCols === 3 ? 'bg-[#0B1F3A] text-white' : 'text-[#0B1F3A]/60 hover:text-[#0B1F3A]'
                  }`}
                >
                  <Columns3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setGridCols(4)}
                  aria-label="4-column grid"
                  className={`p-1.5 cursor-pointer ${
                    gridCols === 4 ? 'bg-[#0B1F3A] text-white' : 'text-[#0B1F3A]/60 hover:text-[#0B1F3A]'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="catalog-sort" className="text-xs text-[#0B1F3A]/60 hidden sm:inline">
                  Sort by:
                </label>
                <select
                  id="catalog-sort"
                  value={sort}
                  onChange={(e) => updateParam('sort', e.target.value)}
                  className="px-3 py-1.5 bg-[#F8F6F2] border border-[#E5E0D6] text-xs font-medium text-[#0B1F3A]"
                >
                  <option value="newest">Date: New to Old</option>
                  <option value="featured">Featured First</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name_asc">Alphabetical: A–Z</option>
                  <option value="name_desc">Alphabetical: Z–A</option>
                </select>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-4 mb-6 bg-red-50 border border-red-200 text-sm text-red-800">{error}</div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white border border-[#E5E0D6] h-80 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white border border-[#E5E0D6] p-14 text-center">
              <h3 className="font-serif text-2xl text-[#0B1F3A] mb-2">No matching fabrics found</h3>
              <p className="text-sm text-[#0B1F3A]/65 mb-6 max-w-md mx-auto">
                Try clearing one of your active filters or explore our full collection of unstitched fabrics.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-6 py-2.5 bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#16325B] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 gap-6 ${
                  gridCols === 2
                    ? 'lg:grid-cols-2'
                    : gridCols === 4
                      ? 'lg:grid-cols-3 xl:grid-cols-4'
                      : 'lg:grid-cols-3'
                }`}
              >
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => updateParam('page', String(currentPage - 1))}
                    className="px-4 py-2 border border-[#E5E0D6] bg-white text-xs font-medium text-[#0B1F3A] hover:border-[#0B1F3A] disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => updateParam('page', String(pg))}
                      className={`w-9 h-9 text-xs font-semibold tabular-nums border transition-colors cursor-pointer ${
                        pg === currentPage
                          ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                          : 'bg-white text-[#0B1F3A] border-[#E5E0D6] hover:border-[#0B1F3A]'
                      }`}
                    >
                      {pg}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => updateParam('page', String(currentPage + 1))}
                    className="px-4 py-2 border border-[#E5E0D6] bg-white text-xs font-medium text-[#0B1F3A] hover:border-[#0B1F3A] disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0B1F3A]/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative z-10 w-80 max-w-[85vw] bg-[#F8F6F2] h-full overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-[#E5E0D6]">
              <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">Filter Fabrics</h3>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-[#0B1F3A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
