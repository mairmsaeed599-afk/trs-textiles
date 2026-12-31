import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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

  return (
    <section className="relative w-full h-[460px] sm:h-[520px] lg:h-[580px] overflow-hidden bg-[#0B1F3A]">
      <SafeImage
        src={activeBanner.image_url}
        alt={activeBanner.title}
        className="w-full h-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0B1F3A]/90 via-[#0B1F3A]/55 to-[#0B1F3A]/35" />

      <div className="absolute inset-0 max-w-7xl mx-auto px-4 sm:px-6 flex items-center">
        <div className="max-w-xl text-white space-y-5">
          {activeBanner.badge_text && (
            <p className="absolute top-5 right-5 z-20 px-3.5 py-1.5 rounded-sm bg-[#0B1F3A]/85 border border-white/25 text-white text-xs sm:text-sm font-bold uppercase tracking-[0.18em] shadow-md">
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
              className="inline-flex items-center gap-2 px-6 py-3.5 border border-white/30 text-white text-sm font-medium hover:bg-white/10 transition-colors"
            >
              Explore All
            </Link>
          </div>
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
            aria-label="Previous campaign slide"
            className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#0B1F3A]/70 hover:bg-[#0B1F3A] text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
            aria-label="Next campaign slide"
            className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#0B1F3A]/70 hover:bg-[#0B1F3A] text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2.5">
            {slides.map((b, i) => (
              <button
                key={b.id ?? i}
                type="button"
                onClick={() => setSlideIdx(i)}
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
