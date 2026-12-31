import { CustomerReviews } from '../components/CustomerReviews';
import { TrustFeaturesStrip } from '../components/TrustFeaturesStrip';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import HeroSection from '../components/HeroSection';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Truck,
  ShieldCheck,
  RefreshCw,
  Headphones,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export function HomePage() {
  const { storefront, storefrontLoading } = useStore();  const [showcaseTab, setShowcaseTab] = useState<'featured' | 'new' | 'sale'>('featured');  const categories = storefront?.categories || [];
  type StorefrontProduct = {
    _id?: string | number;
    id?: string | number;
    slug?: string;
    category_id?: number | string | null;
    category_slug?: string | null;
    category_name?: string | null;
    images?: string[] | string | null;
  };
  type DerivedCategory = {
    id: number | string;
    name: string;
    slug: string;
    image_url: string;
    is_active: boolean;
    product_count: number;
    subcategories: Array<{
      id: number | string;
      name: string;
      slug: string;
      image_url?: string;
      is_active?: boolean;
      product_count?: number;
    }>;
  };
  const derivedProductsForCats: StorefrontProduct[] = Array.from(
    [
      ...(storefront?.featuredProducts || []),
      ...(storefront?.newArrivals || []),
      ...(storefront?.saleProducts || []),
    ].reduce((map, p, idx) => {
      const prod = p as StorefrontProduct;
      const key = String(prod?._id ?? prod?.id ?? prod?.slug ?? idx);
      if (!map.has(key)) map.set(key, prod);
      return map;
    }, new Map<string, StorefrontProduct>()).values(),
  );
  const effectiveCategories: DerivedCategory[] = categories.length > 0
    ? (categories as DerivedCategory[])
    : Array.from(
        derivedProductsForCats.reduce((map, p) => {
          const slug = String(p.category_slug || "").trim();
          const name = String(p.category_name || "").trim();
          if (!slug && !name) return map;
          const key = slug || name.toLowerCase().replace(/\s+/g, "-");
          const rawImg = Array.isArray(p.images)
            ? p.images[0]
            : typeof p.images === "string"
              ? p.images.trim().split(/\s+/)[0]
              : "";
          const img = rawImg || "";
          if (!map.has(key)) {
            map.set(key, {
              id: p.category_id || key,
              name: name || slug,
              slug: key,
              image_url: img,
              is_active: true,
              product_count: 1,
              subcategories: [],
            });
          } else {
            const cur = map.get(key);
            if (cur) {
              cur.product_count = Number(cur.product_count || 0) + 1;
              if (!cur.image_url && img) cur.image_url = img;
            }
          }
          return map;
        }, new Map<string, { id: number | string; name: string; slug: string; image_url: string; is_active: boolean; product_count: number; subcategories: Array<{ id: number | string; name: string; slug: string; image_url?: string; is_active?: boolean; product_count?: number }> }>()).values(),
      );
  // Keep main categories and include subcategories (API first, fallback to storefront products)
  const allStorefrontProducts = [
    ...(storefront?.featuredProducts || []),
    ...(storefront?.newArrivals || []),
    ...(storefront?.saleProducts || []),
  ] as Array<{
    category_slug?: string | null;
    subcategory_slug?: string | null;
    subcategory_name?: string | null;
    images?: string[];
  }>;

  const derivedSubMap = new Map<string, { id: string; name: string; slug: string; image_url: string; product_count: number; parentSlug: string; parentName: string; to: string }>();
  for (const prod of allStorefrontProducts) {
    const subSlug = String(prod.subcategory_slug || '').trim();
    const subName = String(prod.subcategory_name || '').trim();
    const parentSlug = String(prod.category_slug || '').trim();
    if (!subSlug || !subName || !parentSlug) continue;
    const key = `${parentSlug}::${subSlug}`;
    const parentCat = effectiveCategories.find((c) => c.slug === parentSlug);
    const existing = derivedSubMap.get(key);
    if (existing) {
      existing.product_count += 1;
    } else {
      derivedSubMap.set(key, {
        id: `sub-derived-${parentSlug}-${subSlug}`,
        name: subName,
        slug: subSlug,
        image_url: prod.images?.[0] || parentCat?.image_url || '',
        product_count: 1,
        parentSlug,
        parentName: parentCat?.name || parentSlug,
        to: `/category/${encodeURIComponent(parentSlug)}?subcategory=${encodeURIComponent(subSlug)}`,
      });
    }
  }

  const circularCollections = [
    ...effectiveCategories
      .filter((cat) => cat.is_active !== false)
      .map((cat) => ({
        id: `cat-${cat.id}`,
        name: cat.name,
        slug: cat.slug,
        image_url: cat.image_url,
        product_count: Number(cat.product_count || 0),
        parentSlug: cat.slug,
        parentName: 'Main Category',
        to: `/category/${encodeURIComponent(cat.slug)}`,
      })),
    ...effectiveCategories.flatMap((cat) => {
      const apiSubs = ((cat.subcategories || []) as Array<{ id: number | string; name: string; slug: string; image_url?: string; is_active?: boolean; product_count?: number }>)
        .filter((s) => s.is_active !== false);

      const mappedApiSubs = apiSubs.map((s) => ({
        id: `sub-${cat.id}-${s.id}`,
        name: s.name,
        slug: s.slug,
        image_url: s.image_url,
        product_count: Number(s.product_count || 0),
        parentSlug: cat.slug,
        parentName: cat.name,
        to: `/category/${encodeURIComponent(cat.slug)}?subcategory=${encodeURIComponent(s.slug)}`,
      }));

      const seenSlugs = new Set(mappedApiSubs.map((s) => String(s.slug).toLowerCase()));
      const extraDerivedSubs = Array.from(derivedSubMap.values())
        .filter((item) => item.parentSlug === cat.slug && !seenSlugs.has(String(item.slug).toLowerCase()));

      return [...mappedApiSubs, ...extraDerivedSubs];
    }),
  ];

  const showcaseProducts =
    showcaseTab === 'featured'
      ? storefront?.featuredProducts || []
      : showcaseTab === 'new'
        ? storefront?.newArrivals || []
        : storefront?.saleProducts || [];

  if (storefrontLoading && !storefront) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24 text-center">
        <p className="font-sans text-xl text-[#0B1F3A]/70">Loading TRS TEXTILE collections...</p>
      </div>
    );
  }

  return (
    <div>
      {/* 1. Editorial Hero Banner Slider */}
      <HeroSection banners={storefront?.banners} />

      {/* Service Assurance Strip */}
      <section className="bg-white border-b border-[#E5E0D6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-center gap-3.5">
          </div>
        </div>
      </section>

      {/* 2. Shop By Category (MEN / WOMEN / KIDS + Circular Fabric Collections) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-10">
        <div className="flex items-center justify-center gap-5 mb-10">
          <span className="h-px w-12 sm:w-24 bg-[#C9A227]" />
          <h2 className="font-sans text-2xl sm:text-3xl font-semibold text-[#0B1F3A] tracking-wide text-center">
            Shop By Category
          </h2>
          <span className="h-px w-12 sm:w-24 bg-[#C9A227]" />
        </div>

      {/* Men / Women / Kids main category cards removed */}

        {/* Circular Curated Fabric Collections (Inspired by Sabri Textile Reference) */}
        {circularCollections.length > 0 && (
          <div className="mt-14 pt-12 border-t border-[#E5E0D6]">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#A68218] mb-1">
                  Signature Looms
                </p>
                <h3 className="font-sans text-2xl font-semibold text-[#0B1F3A]">
                  Browse By Fabric Collection
                </h3>
              </div>
              <Link
                to="/products"
                className="text-sm font-medium text-[#0B1F3A] hover:text-[#A68218] border-b border-[#C9A227] pb-0.5 whitespace-nowrap"
              >
                All Collections &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
              {circularCollections.map((col) => (
                <Link
                  key={col.id}
                    to={col.to}
                  className="group flex flex-col items-center text-center"
                >
                  <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-full overflow-hidden border-2 border-[#E5E0D6] group-hover:border-[#C9A227] transition-colors bg-[#F1ECE3] mb-3.5">
                    <SafeImage
                      src={col.image_url}
                      alt={col.name}
                      fallbackLabel={col.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <span className="text-sm font-medium text-[#0B1F3A] group-hover:text-[#A68218] transition-colors">
                    {col.name}{' '}
                    <sup className="text-[11px] text-[#0B1F3A]/55 tabular-nums font-normal">
                      {col.product_count}
                    </sup>
                  </span>
                  <span className="text-[11px] text-[#0B1F3A]/50 mt-0.5">{col.parentName}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. Curated Product Showcase (Featured / New Arrivals / Seasonal Sale) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-9">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#A68218] mb-1">
              Curated For You
            </p>
            <h2 className="font-sans text-3xl font-semibold text-[#0B1F3A]">
              {showcaseTab === 'featured'
                ? 'Featured Collections'
                : showcaseTab === 'new'
                  ? 'New Arrivals'
                  : 'Seasonal Sale & Promotions'}
            </h2>
          </div>

          <div className="inline-flex items-center bg-white border border-[#E5E0D6] p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setShowcaseTab('featured')}
              className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                showcaseTab === 'featured'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-[#0B1F3A]/70 hover:text-[#0B1F3A]'
              }`}
            >
              Featured
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('new')}
              className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                showcaseTab === 'new'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-[#0B1F3A]/70 hover:text-[#0B1F3A]'
              }`}
            >
              New Arrivals
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('sale')}
              className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                showcaseTab === 'sale'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-[#0B1F3A]/70 hover:text-[#0B1F3A]'
              }`}
            >
              Sale Offers
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {showcaseProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            to={
              showcaseTab === 'featured'
                ? '/featured'
                : showcaseTab === 'new'
                  ? '/new-arrivals'
                  : '/sale'
            }
            className="inline-flex items-center gap-2 px-8 py-3.5 border border-[#0B1F3A] text-[#0B1F3A] text-sm font-medium hover:bg-[#0B1F3A] hover:text-white transition-colors"
          >
            View Complete Collection
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 4. Craftsmanship & Pakistani Textile Heritage Story */}
      {/* TRS Textile Loom Standard section removed */}
    
      {/* Trust Strip */}
      <TrustFeaturesStrip />
      <CustomerReviews />
</div>
  );
}




