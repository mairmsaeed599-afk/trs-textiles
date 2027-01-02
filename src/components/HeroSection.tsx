import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { SafeImage } from './SafeImage';
import type { Banner } from '../types';
import fallbackWinterImg from '../assets/images/hero_winter_khaddar_1797405949116.jpg';

interface HeroSectionProps {
  banners?: Banner[] | null;
}

const FALLBACK_BANNERS: Banner[] = [
  {
    id: 0,
    title: '',
    subtitle: '',
    badge_text: '',
    cta_text: 'Shop Now',
    cta_link: '/products',
    image_url: fallbackWinterImg,
    sort_order: 1,
    is_active: true,
  },
];

export default function HeroSection({ banners }: HeroSectionProps) {
  const navigate = useNavigate();
  const slides = banners && banners.length > 0 ? banners : FALLBACK_BANNERS;
  const [slideIdx, setSlideIdx] = useState(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );

  useEffect(() => {
    setSlideIdx(0);
  }, [slides.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const activeBanner = slides[slideIdx] || slides[0];
  if (!activeBanner) return null;

  const targetHref = activeBanner.cta_link || '/products';
  const cleanTitle = (activeBanner.title || '').trim();
  const hasTitle = Boolean(cleanTitle && cleanTitle !== '.');
  const showTitle = hasTitle && (activeBanner as { show_title?: boolean }).show_title !== false;
  const hasSubtitle = Boolean(activeBanner.subtitle && activeBanner.subtitle.trim());
  const hasBadge = Boolean(activeBanner.badge_text && activeBanner.badge_text.trim());
  const hasCta = Boolean(activeBanner.cta_text && activeBanner.cta_text.trim());

  const activeImageSrc =
    isMobile && activeBanner.mobile_image_url
      ? activeBanner.mobile_image_url
      : activeBanner.image_url;

  const handleBannerClick = () => {
    if (/^https?:\/\//i.test(targetHref)) {
      window.open(targetHref, '_blank', 'noopener,noreferrer');
    } else {
      navigate(targetHref);
    }
  };

  return (
    <section
      role="link"
      tabIndex={0}
      aria-label={hasTitle ? cleanTitle : (activeBanner.badge_text || activeBanner.cta_text || 'TRS Textile Campaign')}
      onClick={handleBannerClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleBannerClick();
        }
      }}
      className="group relative w-full aspect-[3/4] min-h-[430px] max-h-[580px] sm:aspect-auto sm:min-h-0 sm:max-h-none sm:h-[520px] lg:h-[580px] overflow-hidden bg-[#0B1F3A] cursor-pointer"
    >
      <SafeImage
        src={activeImageSrc}
        alt={hasTitle ? cleanTitle : (activeBanner.badge_text || 'TRS Textile Campaign Banner')}
        loading="eager"
        decoding="async"
        fetchPriority={slideIdx === 0 ? 'high' : 'auto'}
        className={
          isMobile && activeBanner.mobile_image_url
            ? 'w-full h-full object-cover object-top'
            : 'w-full h-full object-cover object-top sm:object-center'
        }
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 to-transparent" />

      {hasBadge && (
        <span className="pointer-events-none absolute right-4 sm:right-12 top-4 sm:top-10 z-20 font-serif text-white text-base sm:text-3xl lg:text-4xl font-bold uppercase tracking-[0.14em] drop-shadow-[0_3px_14px_rgba(0,0,0,0.75)]">
          {activeBanner.badge_text}
        </span>
      )}

      {(hasTitle || hasSubtitle) && (
        <div className="pointer-events-none absolute inset-0 max-w-7xl mx-auto px-12 sm:px-6 pb-12 sm:pb-0 flex items-center">
          <div className="max-w-xl text-white space-y-3">
            {showTitle && (
              <h1 className="font-sans text-2xl sm:text-5xl font-semibold leading-[1.1] tracking-tight drop-shadow-[0_3px_14px_rgba(0,0,0,0.75)]">
                {cleanTitle}
              </h1>
            )}
            {hasSubtitle && (
              <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-lg drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
                {activeBanner.subtitle}
              </p>
            )}
          </div>
        </div>
      )}

      {hasCta && (
        <span className="pointer-events-none absolute right-4 sm:right-12 bottom-4 sm:bottom-8 z-20 inline-flex items-center gap-2 text-white text-sm sm:text-base font-semibold tracking-wide drop-shadow-[0_3px_12px_rgba(0,0,0,0.8)] group-hover:translate-x-1 transition-transform">
          {activeBanner.cta_text}
          <ArrowRight className="w-4 h-4" />
        </span>
      )}

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
            }}
            aria-label="Previous campaign slide"
            className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-10 sm:h-10 bg-[#0B1F3A]/70 hover:bg-[#0B1F3A] text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSlideIdx((prev) => (prev + 1) % slides.length);
            }}
            aria-label="Next campaign slide"
            className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-10 sm:h-10 bg-[#0B1F3A]/70 hover:bg-[#0B1F3A] text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5">
            {slides.map((b, i) => (
              <button
                key={b.id ?? i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSlideIdx(i);
                }}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-2.5 transition-all cursor-pointer ${
                  i === slideIdx ? 'w-8 bg-white' : 'w-2.5 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}


