import { CustomerReviews } from '../components/CustomerReviews';
import { TrustFeaturesStrip } from '../components/TrustFeaturesStrip';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
  const { storefront, storefrontLoading } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [showcaseTab, setShowcaseTab] = useState<'featured' | 'new' | 'sale'>('featured');

  const fallbackBanners = [
    {
      id: 'fallback-winter-2026',
      title: 'TRS Textile Winter Collection',
      subtitle: 'Unstitched fabrics, khaddar, and seasonal weaves crafted for everyday wear.',
      badge_text: 'Winter 2026',
      image_url: '/assets/aistudio/TRS_Textiles_Winter_2026_Homepage_1166044e.png',
      cta_text: 'Shop Collection',
      cta_link: '/products',
    },
  ];

  const banners =
    storefront?.banners && storefront.banners.length > 0
      ? storefront.banners
      : fallbackBanners;
  const categories = storefront?.categories || [];

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [banners.length]);

  const activeBanner = banners[slideIdx] || banners[0];

  // Collect up to 6 highlighted fabric subcategories evenly across Men, Women, and Kids (2 per department)
  const circularCollections = [
    ...categories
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
    ...categories.flatMap((cat) =>
      (cat.subcategories || [])
        .filter((s) => s.is_active !== false)
        .map((s) => ({
          id: `sub-${cat.id}-${s.id}`,
          name: s.name,
          slug: s.slug,
          image_url: s.image_url,
          product_count: Number(s.product_count || 0),
          parentSlug: cat.slug,
          parentName: cat.name,
          to: `/category/${encodeURIComponent(cat.slug)}?subcategory=${encodeURIComponent(s.slug)}`,
        }))
    ),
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
      {activeBanner && (
        <section className="relative w-full h-[460px] sm:h-[520px] lg:h-[580px] overflow-hidden bg-[#0B1F3A]">
          <SafeImage
            src={activeBanner.image_url}
            alt={activeBanner.title}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1F3A]/85 via-[#0B1F3A]/55 to-[#0B1F3A]/20" />

          <div className="absolute inset-0 max-w-7xl mx-auto px-4 sm:px-6 flex items-center">
            <div className="max-w-xl text-white space-y-5">
              {activeBanner.badge_text && (
                <p className="text-xs sm:text-sm tracking-[0.2em] uppercase text-[#C9A227] font-medium">
                  {activeBanner.badge_text}
                </p>
              )}
              <h1 className="font-sans text-4xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.1] tracking-tight">
                {activeBanner.title}
              </h1>
              <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-lg">
                {activeBanner.subtitle}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to={activeBanner.cta_link || '/products'}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#C9A227] text-[#0B1F3A] text-sm font-semibold tracking-wide hover:bg-[#D8B43C] transition-colors"
                >
                  {activeBanner.cta_text || 'Shop Collection'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/products"
                  className="inline-flex items-center px-6 py-3.5 border border-white/50 text-white text-sm font-medium hover:bg-white/10 transition-colors"
                >
                  View All Fabrics
                </Link>
              </div>
            </div>
          </div>

          {banners.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => (prev - 1 + banners.length) % banners.length)}
                aria-label="Previous campaign slide"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#0B1F3A]/70 hover:bg-[#0B1F3A] text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => (prev + 1) % banners.length)}
                aria-label="Next campaign slide"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#0B1F3A]/70 hover:bg-[#0B1F3A] text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2.5">
                {banners.map((b, i) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSlideIdx(i)}
                    aria-label={`Go to slide ${i + 1}`}
                    className={`h-2 transition-all cursor-pointer ${
                      i === slideIdx ? 'w-8 bg-[#C9A227]' : 'w-2 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      )}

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
                All Collections →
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




