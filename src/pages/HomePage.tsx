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
      title: 'TRS Textiles Winter Collection',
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
  const circularCollections = categories
    .flatMap((cat) =>
      cat.subcategories
        .filter((s) => Number(s.product_count || 0) > 0)
        .slice(0, 2)
        .map((s) => ({ ...s, parentSlug: cat.slug, parentName: cat.name }))
    )
    .slice(0, 6);

  const showcaseProducts =
    showcaseTab === 'featured'
      ? storefront?.featuredProducts || []
      : showcaseTab === 'new'
        ? storefront?.newArrivals || []
        : storefront?.saleProducts || [];

  if (storefrontLoading && !storefront) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24 text-center">
        <p className="font-serif text-xl text-[#0B1F3A]/70">Loading TRS TEXTILES collections...</p>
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
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.1] tracking-tight">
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
            <Truck className="w-6 h-6 text-[#0B1F3A] shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-semibold text-[#0B1F3A]">Free Delivery Nationwide</p>
              <p className="text-xs text-[#0B1F3A]/60">Orders above Rs. 5,000 across Pakistan</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <ShieldCheck className="w-6 h-6 text-[#0B1F3A] shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-semibold text-[#0B1F3A]">Cash on Delivery &amp; Secure Pay</p>
              <p className="text-xs text-[#0B1F3A]/60">COD, Bank Transfer, JazzCash &amp; Cards</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <Headphones className="w-6 h-6 text-[#0B1F3A] shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-semibold text-[#0B1F3A]">Dedicated Fabric Support</p>
              <p className="text-xs text-[#0B1F3A]/60">Direct atelier guidance 7 days a week</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <RefreshCw className="w-6 h-6 text-[#0B1F3A] shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-semibold text-[#0B1F3A]">7-Day Hassle-Free Exchange</p>
              <p className="text-xs text-[#0B1F3A]/60">Simple returns on unstitched articles</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop By Category (MEN / WOMEN / KIDS + Circular Fabric Collections) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-10">
        <div className="flex items-center justify-center gap-5 mb-10">
          <span className="h-px w-12 sm:w-24 bg-[#C9A227]" />
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A] tracking-wide text-center">
            Shop By Category
          </h2>
          <span className="h-px w-12 sm:w-24 bg-[#C9A227]" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group relative h-64 overflow-hidden bg-[#0B1F3A] border border-[#E5E0D6]"
            >
              <SafeImage
                src={cat.image_url}
                alt={cat.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B1F3A]/85 via-[#0B1F3A]/50 to-transparent" />
              <div className="absolute inset-0 p-7 flex flex-col justify-between text-white">
                <span className="text-xs text-[#C9A227] tracking-widest uppercase font-medium">
                  {cat.subcategories.length} Fabric Lines
                </span>
                <div>
                  <h3 className="font-serif text-3xl font-semibold mb-1.5">{cat.name}</h3>
                  <p className="text-xs text-white/80 line-clamp-2 max-w-[240px] mb-4">
                    {cat.description}
                  </p>
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C9A227] group-hover:gap-3 transition-all">
                    Shop Now <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Circular Curated Fabric Collections (Inspired by Sabri Textile Reference) */}
        {circularCollections.length > 0 && (
          <div className="mt-14 pt-12 border-t border-[#E5E0D6]">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#A68218] mb-1">
                  Signature Looms
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#0B1F3A]">
                  Browse By Fabric Collection
                </h3>
              </div>
              <Link
                to="/products"
                className="text-sm font-medium text-[#0B1F3A] hover:text-[#A68218] border-b border-[#C9A227] pb-0.5 whitespace-nowrap"
              >
                All Collections â†’
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
              {circularCollections.map((col) => (
                <Link
                  key={col.id}
                  to={`/category/${col.parentSlug}?subcategory=${encodeURIComponent(col.slug)}`}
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
            <h2 className="font-serif text-3xl font-semibold text-[#0B1F3A]">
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-8">
        <div className="bg-[#0B1F3A] text-white grid grid-cols-1 lg:grid-cols-12 items-stretch border border-[#0B1F3A]">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-5">
            <p className="text-xs uppercase tracking-[0.2em] text-[#C9A227] font-medium">
              The TRS Textiles Loom Standard
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight">
              Woven With Heritage, Tailored For Modern Pakistan
            </h2>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed">
              From long-staple Giza cotton and 8-pound spun Boski in our Faisalabad mills to delicate
              Schiffli lawn embroidery and micro-9000 winter velvet, every yard carries our selvedge
              promise of enduring drape, colorfast richness, and breathable comfort.
            </p>
            <div className="grid grid-cols-3 gap-4 pt-3 border-t border-white/15">
              <div>
                <p className="font-serif text-2xl font-semibold text-[#C9A227] tabular-nums">38+</p>
                <p className="text-xs text-white/65 mt-0.5">Fabric Categories</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-semibold text-[#C9A227] tabular-nums">100%</p>
                <p className="text-xs text-white/65 mt-0.5">Mill-Verified Yarns</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-semibold text-[#C9A227] tabular-nums">48â€“72h</p>
                <p className="text-xs text-white/65 mt-0.5">Nationwide Dispatch</p>
              </div>
            </div>
            <div className="pt-3 flex flex-wrap gap-4">
              <Link
                to="/about"
                className="px-6 py-3 bg-[#C9A227] text-[#0B1F3A] text-sm font-semibold hover:bg-[#D8B43C] transition-colors"
              >
                Our Heritage
              </Link>
              <Link
                to="/contact"
                className="px-6 py-3 border border-white/40 text-white text-sm font-medium hover:bg-white/10 transition-colors"
              >
                Bulk &amp; Wholesale Inquiry
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[320px] lg:h-full">
            <SafeImage
              src="/src/assets/images/women_embroidered_lawn_1797405947683.jpg"
              alt="TRS Textiles Embroidered Craftsmanship"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

