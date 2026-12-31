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
    title: 'TRS Textile Winter Collection',
    subtitle: 'Unstitched fabrics, khaddar, and seasonal weaves crafted for everyday wear.',
    badge_text: 'New Season',
    cta_text: 'Shop Collection',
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

  useEffect(() => {
    setSlideIdx(0);
  }, [slides.length]);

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
  const hasTitle = Boolean(activeBanner.title && activeBanner.title.trim());
  const hasSubtitle = Boolean(activeBanner.subtitle && activeBanner.subtitle.trim());
  const hasCta = Boolean(activeBanner.cta_text && activeBanner.cta_text.trim());
  const hasOverlayContent = hasTitle || hasSubtitle || hasCta;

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
      aria-label={activeBanner.title || activeBanner.badge_text || 'Open campaign'}
      onClick={handleBannerClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleBannerClick();
        }
      }}
      className="group relative w-full h-[460px] sm:h-[520px] lg:h-[580px] overflow-hidden bg-[#0B1F3A] cursor-pointer"
    >
      <SafeImage
        src={activeBanner.image_url}
        alt={activeBanner.title || 'TRS Textile Hero Banner'}
        className="w-full h-full object-cover object-center"
      />

      {hasOverlayContent && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1F3A]/65 via-[#0B1F3A]/20 to-transparent" />
      )}

      {activeBanner.badge_text && activeBanner.badge_text.trim() && (
        <span className="pointer-events-none absolute right-6 sm:right-12 top-1/2 -translate-y-1/2 z-20 font-serif text-white text-2xl sm:text-4xl lg:text-5xl font-bold uppercase tracking-[0.14em] drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)]">
          {activeBanner.badge_text}
        </span>
      )}

      {hasOverlayContent && (
        <div className="pointer-events-none absolute inset-0 max-w-7xl mx-auto px-4 sm:px-6 flex items-center">
          <div className="max-w-xl text-white space-y-5">
            {hasTitle && (
              <h1 className="font-sans text-4xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.1] tracking-tight">
                {activeBanner.title}
              </h1>
            )}
            {hasSubtitle && (
              <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-lg">
                {activeBanner.subtitle}
              </p>
            )}
            {hasCta && (
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#C9A227] text-[#0B1F3A] text-sm font-semibold tracking-wide group-hover:bg-[#D8B43C] transition-colors">
                  {activeBanner.cta_text}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            )}
          </div>
        </div>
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
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 bg-[#0B1F3A]/70 hover:bg-[#0B1F3A] text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer"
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
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 bg-[#0B1F3A]/70 hover:bg-[#0B1F3A] text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer"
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
                  i === slideIdx ? 'w-8 bg-[#C9A227]' : 'w-2.5 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
