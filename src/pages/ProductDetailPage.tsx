import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import ProductReviews from '../components/ProductReviews';
import {
  Heart,
  ShoppingBag,
  Minus,
  Plus,
  Truck,
  ShieldCheck,
  RefreshCw,
  Star,
  Check,
  ZoomIn,
  Ruler,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { apiRequest, formatPKR, formatWhatsAppNumber } from '../api';
import { useStore } from '../context/StoreContext';
import type { Product, Review } from '../types';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { WhatsAppIcon } from '../components/WhatsAppIcon';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlistIds, user, storefront, showToast } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);

  // Review form state
  const [reviewName, setReviewName] = useState(user?.name || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmittedNotice, setReviewSubmittedNotice] = useState('');

  useEffect(() => {
    if (user?.name) setReviewName(user.name);
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest<{
          product: Product;
          reviews: Review[];
          relatedProducts: Product[];
        }>(`/api/products/${slug}`);
        if (!cancelled) {
          setProduct(data.product);
          setReviews(data.reviews);
          setRelated(data.relatedProducts);
          setActiveImageIdx(0);
          setSelectedColor(data.product.colors[0] || '');
          setSelectedSize(data.product.sizes[0] || '');
          setQuantity(1);
          setReviewSubmittedNotice('');
          document.title = `${data.product.name} | TRS TEXTILES`;
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Product not found.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (slug) void load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleBuyNow = async () => {
    if (!product) return;
    const added = await addToCart(product, quantity, selectedColor, selectedSize);
    if (!added) return;
    navigate('/checkout');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      const res = await apiRequest<{ review: Review; pendingApproval?: boolean; message?: string }>(
        `/api/products/${product.id}/reviews`,
        {
          method: 'POST',
          body: JSON.stringify({
            customer_name: reviewName,
            rating: reviewRating,
            title: reviewTitle,
            comment: reviewComment,
          }),
        }
      );
      if (!res.pendingApproval) {
        setReviews((prev) => [res.review, ...prev]);
      } else {
        setReviewSubmittedNotice(
          res.message || 'Thank you! Your review has been submitted and will appear once approved.'
        );
      }
      setReviewTitle('');
      setReviewComment('');
      showToast(res.message || 'Thank you! Your review has been submitted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-6 h-[480px] bg-white border border-[#E5E0D6]" />
          <div className="lg:col-span-6 h-[480px] bg-white border border-[#E5E0D6]" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-3xl text-[#0B1F3A] mb-3">Product Not Found</h1>
        <p className="text-sm text-[#0B1F3A]/65 mb-6">{error || 'This fabric article may have been moved.'}</p>
        <Link to="/products" className="px-6 py-3 bg-[#0B1F3A] text-white text-sm font-medium">
          Browse All Products
        </Link>
      </div>
    );
  }

  const hasDiscount = product.discount_price !== null && product.discount_price < product.price;
  const effectivePrice = hasDiscount ? Number(product.discount_price) : product.price;
  const savings = hasDiscount ? product.price - effectivePrice : 0;
  const isWishlisted = wishlistIds.includes(product.id);
  const outOfStock = product.stock_quantity <= 0;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#0B1F3A]/60 flex flex-wrap items-center gap-2 mb-8">
        <Link to="/" className="hover:text-[#0B1F3A]">Home</Link>
        <span>/</span>
        {product.category_slug && (
          <>
            <Link to={`/category/${product.category_slug}`} className="hover:text-[#0B1F3A]">
              {product.category_name}
            </Link>
            <span>/</span>
          </>
        )}
        {product.subcategory_slug && (
          <>
            <Link
              to={`/category/${product.category_slug}?subcategory=${encodeURIComponent(product.subcategory_slug)}`}
              className="hover:text-[#0B1F3A]"
            >
              {product.subcategory_name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-[#0B1F3A] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Split: Gallery Left + Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
          <div
            onClick={() => setZoomOpen(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setZoomOpen(true);
            }}
            aria-label="Zoom product photograph"
            className="group relative aspect-[3/4] w-full bg-white border border-[#E5E0D6] overflow-hidden cursor-zoom-in"
          >
            <SafeImage
              src={product.images[activeImageIdx] || product.images[0]}
              alt={product.name}
              fallbackLabel={product.fabric_type}
              className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F3A]/80 text-white text-xs font-medium">
              <ZoomIn className="w-3.5 h-3.5 text-[#C9A227]" />
              Zoom
            </span>
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[3/4] overflow-hidden border transition-colors cursor-pointer ${
                    idx === activeImageIdx ? 'border-[#0B1F3A] ring-1 ring-[#0B1F3A]' : 'border-[#E5E0D6] opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover object-top" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-6 bg-white border border-[#E5E0D6] p-6 sm:p-8 space-y-6">
          <div className="space-y-2 border-b border-[#F1ECE3] pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#0B1F3A]/60">
              <span>
                {product.brand_name || 'TRS Textiles'} · {product.fabric_type}
              </span>
              <span className="font-mono">SKU: {product.sku}</span>
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A] leading-tight">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-semibold text-[#0B1F3A]">
                  {formatPKR(effectivePrice)}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-base text-[#0B1F3A]/45 line-through">
                      {formatPKR(product.price)}
                    </span>
                    <span className="text-xs font-semibold text-[#8B1E24]">
                      Save {formatPKR(savings)}
                    </span>
                  </>
                )}
              </div>

              {avgRating && (
                <div className="flex items-center gap-1.5 text-xs text-[#0B1F3A]/75">
                  <Star className="w-4 h-4 text-[#C9A227] fill-[#C9A227]" />
                  <span className="font-semibold tabular-nums">{avgRating}</span>
                  <span>({reviews.length} review{reviews.length === 1 ? '' : 's'})</span>
                </div>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-[15px] text-[#0B1F3A]/80 leading-relaxed">
            {product.description}
          </p>

          {/* Shade / Color Selector */}
          {product.colors.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1F3A]/65 mb-2.5">
                Available Shade: <span className="text-[#0B1F3A] normal-case">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      selectedColor === c
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                        : 'bg-[#F8F6F2] text-[#0B1F3A] border-[#E5E0D6] hover:border-[#0B1F3A]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size / Cutting Selector */}
          {product.sizes.length > 0 && (
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1F3A]/65">
                  Cutting / Size: <span className="text-[#0B1F3A] normal-case">{selectedSize}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setSizeChartOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#A68218] hover:underline cursor-pointer"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  Size &amp; Cutting Guide
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      selectedSize === s
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                        : 'bg-[#F8F6F2] text-[#0B1F3A] border-[#E5E0D6] hover:border-[#0B1F3A]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stock Availability & Quantity */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0B1F3A]/65">
                Quantity
              </span>
              <div className="inline-flex items-center border border-[#E5E0D6]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-9 h-9 flex items-center justify-center hover:bg-[#F8F6F2] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock_quantity || 1, q + 1))}
                  aria-label="Increase quantity"
                  className="w-9 h-9 flex items-center justify-center hover:bg-[#F8F6F2] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <span className={`text-xs font-medium flex items-center gap-1.5 ${outOfStock ? 'text-red-700' : 'text-[#166534]'}`}>
              {!outOfStock && <Check className="w-3.5 h-3.5" />}
              {outOfStock ? 'Currently Out of Stock' : `In Stock (${product.stock_quantity} available)`}
            </span>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => void addToCart(product, quantity, selectedColor, selectedSize)}
              className="flex-1 py-3.5 px-6 bg-[#0B1F3A] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#16325B] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#C9A227]" />
              {outOfStock ? 'Sold Out' : 'Add to Shopping Bag'}
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => void handleBuyNow()}
              className="py-3.5 px-6 bg-[#C9A227] text-[#0B1F3A] text-sm font-semibold hover:bg-[#D8B43C] disabled:opacity-50 transition-colors cursor-pointer"
            >
              Buy Now
            </button>
            <button
              type="button"
              onClick={() => void toggleWishlist(product)}
              aria-label="Toggle wishlist"
              className={`w-12 h-12 shrink-0 border flex items-center justify-center transition-colors cursor-pointer ${
                isWishlisted
                  ? 'border-[#C9A227] text-[#C9A227] bg-[#F8F6F2]'
                  : 'border-[#E5E0D6] text-[#0B1F3A]/70 hover:border-[#0B1F3A]'
              }`}
            >
              <Heart className="w-5 h-5" fill={isWishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          <a
            href={`https://wa.me/${formatWhatsAppNumber(storefront?.settings?.whatsapp_number)}?text=${encodeURIComponent(
              `Assalam-o-Alaikum TRS TEXTILES, I would like to order:\nProduct: ${product.name}\nSKU: ${product.sku}\nShade: ${selectedColor || 'Default'}\nSize/Cutting: ${selectedSize || 'Standard'}\nQty: ${quantity}\nPrice: ${formatPKR(effectivePrice * quantity)}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 border border-[#25D366] text-[#128C7E] hover:bg-[#25D366] hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <WhatsAppIcon className="w-4 h-4" />
            Order Directly on WhatsApp
          </a>

          {/* Fabric & Cutting Specification Table */}
          {product.fabric_details && (
            <div className="pt-5 border-t border-[#F1ECE3] space-y-2.5">
              <h2 className="font-serif text-base font-semibold text-[#0B1F3A]">
                Fabric Specifications &amp; Cutting Details
              </h2>
              <div className="bg-[#F8F6F2] p-4 space-y-2 text-xs sm:text-sm text-[#0B1F3A]/80">
                {product.fabric_details.split('|').map((line, idx) => (
                  <p key={idx} className="leading-relaxed">
                    {line.trim()}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Delivery & Authenticity Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#F1ECE3] text-xs text-[#0B1F3A]/75">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#C9A227] shrink-0" />
              <span>2–4 days delivery in Pakistan</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#C9A227] shrink-0" />
              <span>Cash on Delivery available</span>
            </div>
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-[#C9A227] shrink-0" />
              <span>7-day unstitched exchange</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-16 pt-12 border-t border-[#E5E0D6] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-6">
          <h2 className="font-serif text-2xl font-semibold text-[#0B1F3A]">
            Customer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#0B1F3A]/65 bg-white border border-[#E5E0D6] p-6">
              No reviews yet for this fabric. Be the first to share your tailoring and fabric impression.
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-[#E5E0D6] p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-sm text-[#0B1F3A]">{rev.customer_name}</p>
                    <div className="flex items-center gap-0.5 text-[#C9A227]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="w-3.5 h-3.5"
                          fill={i < rev.rating ? 'currentColor' : 'none'}
                        />
                      ))}
                    </div>
                  </div>
                  {rev.title && <p className="font-serif font-semibold text-[#0B1F3A]">{rev.title}</p>}
                  <p className="text-sm text-[#0B1F3A]/75 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form onSubmit={handleSubmitReview} className="bg-white border border-[#E5E0D6] p-6 space-y-4">
            <h3 className="font-serif text-xl font-semibold text-[#0B1F3A]">Write a Review</h3>
            {reviewSubmittedNotice && (
              <div className="p-3 bg-[#F8F6F2] border border-[#C9A227] text-xs text-[#0B1F3A]">
                {reviewSubmittedNotice}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1">Your Name</label>
              <input
                type="text"
                required
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder="e.g. Usman Tariq — Lahore"
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1">Rating</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1 text-[#C9A227] cursor-pointer"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star className="w-5 h-5" fill={star <= reviewRating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1">Headline (Optional)</label>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Summarize your fabric experience"
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B1F3A]/70 mb-1">Review</label>
              <textarea
                required
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share details on drape, color accuracy, weave quality..."
                className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-3 bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#16325B] disabled:opacity-50 cursor-pointer"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E5E0D6]">
          <h2 className="font-serif text-2xl font-semibold text-[#0B1F3A] mb-7">
            You May Also Appreciate
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Buy Bar (Compact <= 64px) */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-white border-t border-[#E5E0D6] px-4 py-3 flex items-center justify-between gap-4 shadow-lg">
        <div className="min-w-0">
          <p className="text-xs text-[#0B1F3A]/60 truncate">{product.name}</p>
          <p className="text-sm font-semibold text-[#0B1F3A] tabular-nums">{formatPKR(effectivePrice)}</p>
        </div>
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => void addToCart(product, quantity, selectedColor, selectedSize)}
          className="px-5 py-2.5 bg-[#0B1F3A] text-white text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          {outOfStock ? 'Sold Out' : 'Add to Bag'}
        </button>
      </div>

      {/* Fullscreen Image Zoom Lightbox */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1F3A]/90 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom view"
            className="absolute top-5 right-5 w-10 h-10 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {product.images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIdx((i) => (i - 1 + product.images.length) % product.images.length);
                }}
                aria-label="Previous photo"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIdx((i) => (i + 1) % product.images.length);
                }}
                aria-label="Next photo"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
          <div
            className="max-w-4xl max-h-[85vh] bg-white p-2 border border-[#C9A227]/40"
            onClick={(e) => e.stopPropagation()}
          >
            <SafeImage
              src={product.images[activeImageIdx] || product.images[0]}
              alt={product.name}
              className="max-h-[80vh] w-auto object-contain mx-auto"
            />
          </div>
        </div>
      )}

      {/* Size Chart & Unstitched Cutting Guide Modal */}
      {sizeChartOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1F3A]/60 flex items-center justify-center p-4"
          onClick={() => setSizeChartOpen(false)}
        >
          <div
            className="bg-white border border-[#E5E0D6] w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 sm:p-8 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F1ECE3] pb-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium">
                  TRS Textiles Standards
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#0B1F3A]">
                  Size Chart &amp; Unstitched Cutting Guide
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSizeChartOpen(false)}
                aria-label="Close size chart"
                className="p-1.5 text-[#0B1F3A]/65 hover:text-[#0B1F3A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs sm:text-sm">
              <h3 className="font-serif text-base font-semibold text-[#0B1F3A]">Unstitched Fabric Cuttings</h3>
              <div className="bg-[#F8F6F2] p-4 space-y-1.5 text-[#0B1F3A]/80">
                <p><strong>Men’s Unstitched Suit:</strong> 4.5 Meters (56&quot; full width) — suitable for Shalwar Kameez up to XXL.</p>
                <p><strong>Women’s Unstitched 3-Piece:</strong> 3.0m Shirt + 2.5m Dupatta/Shawl + 2.5m Trouser.</p>
                <p><strong>Women’s Unstitched 2-Piece:</strong> 2.5m–3.0m Shirt + 2.5m Trouser or Dupatta.</p>
                <p><strong>Kids Unstitched Length:</strong> 3.0 Meters soft cotton / lawn / khaddar.</p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <h3 className="font-serif text-base font-semibold text-[#0B1F3A]">
                Women’s Ready-to-Wear (Inches)
              </h3>
              <table className="w-full text-left border border-[#E5E0D6]">
                <thead className="bg-[#F8F6F2] text-[#0B1F3A]/70 uppercase">
                  <tr>
                    <th className="px-3 py-2">Size</th>
                    <th className="px-3 py-2">Chest</th>
                    <th className="px-3 py-2">Shoulder</th>
                    <th className="px-3 py-2">Shirt Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE3] tabular-nums">
                  <tr><td className="px-3 py-2 font-semibold">XS</td><td className="px-3 py-2">18&quot;</td><td className="px-3 py-2">13.5&quot;</td><td className="px-3 py-2">40&quot;</td></tr>
                  <tr><td className="px-3 py-2 font-semibold">S</td><td className="px-3 py-2">19&quot;</td><td className="px-3 py-2">14&quot;</td><td className="px-3 py-2">41&quot;</td></tr>
                  <tr><td className="px-3 py-2 font-semibold">M</td><td className="px-3 py-2">20.5&quot;</td><td className="px-3 py-2">14.5&quot;</td><td className="px-3 py-2">42&quot;</td></tr>
                  <tr><td className="px-3 py-2 font-semibold">L</td><td className="px-3 py-2">22&quot;</td><td className="px-3 py-2">15.5&quot;</td><td className="px-3 py-2">43&quot;</td></tr>
                  <tr><td className="px-3 py-2 font-semibold">XL</td><td className="px-3 py-2">23.5&quot;</td><td className="px-3 py-2">16&quot;</td><td className="px-3 py-2">44&quot;</td></tr>
                </tbody>
              </table>
            </div>

            <div className="space-y-2 text-xs">
              <h3 className="font-serif text-base font-semibold text-[#0B1F3A]">
                Kids Stitched Sizing (Age Guide)
              </h3>
              <table className="w-full text-left border border-[#E5E0D6]">
                <thead className="bg-[#F8F6F2] text-[#0B1F3A]/70 uppercase">
                  <tr>
                    <th className="px-3 py-2">Age Group</th>
                    <th className="px-3 py-2">Chest</th>
                    <th className="px-3 py-2">Kurta Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE3] tabular-nums">
                  <tr><td className="px-3 py-2 font-semibold">2–3Y</td><td className="px-3 py-2">12.5&quot;</td><td className="px-3 py-2">21&quot;</td></tr>
                  <tr><td className="px-3 py-2 font-semibold">4–5Y</td><td className="px-3 py-2">14&quot;</td><td className="px-3 py-2">24&quot;</td></tr>
                  <tr><td className="px-3 py-2 font-semibold">6–7Y</td><td className="px-3 py-2">15.5&quot;</td><td className="px-3 py-2">27&quot;</td></tr>
                  <tr><td className="px-3 py-2 font-semibold">8–9Y</td><td className="px-3 py-2">17&quot;</td><td className="px-3 py-2">30&quot;</td></tr>
                  <tr><td className="px-3 py-2 font-semibold">10–12Y</td><td className="px-3 py-2">18.5&quot;</td><td className="px-3 py-2">33&quot;</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      <ProductReviews productId={String(product.id)} />
    </div>
  );
}



