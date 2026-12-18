import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { formatPKR } from '../api';
import { useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, toggleWishlist, wishlistIds } = useStore();
  const isWishlisted = wishlistIds.includes(product.id);
  const hasDiscount = product.discount_price !== null && product.discount_price < product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.price - Number(product.discount_price)) / product.price) * 100)
    : 0;
  const outOfStock = product.stock_quantity <= 0;

  return (
    <article className="group flex flex-col bg-white border border-[#E5E0D6] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Image Frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1ECE3]">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            fallbackLabel={product.fabric_type}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Subtle single text kicker top-left */}
        {(hasDiscount || product.is_new_arrival || outOfStock) && (
          <div className="absolute top-3 left-3 bg-[#0B1F3A]/90 text-white px-2.5 py-1 text-[11px] font-medium tracking-wider">
            {outOfStock ? 'Sold Out' : hasDiscount ? `Save ${discountPct}%` : 'New Arrival'}
          </div>
        )}

        {/* Wishlist Action */}
        <button
          type="button"
          onClick={() => void toggleWishlist(product)}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 w-9 h-9 flex items-center justify-center bg-white/95 border border-[#E5E0D6] transition-colors cursor-pointer ${
            isWishlisted ? 'text-[#C9A227]' : 'text-[#0B1F3A]/70 hover:text-[#0B1F3A]'
          }`}
        >
          <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} strokeWidth={1.75} />
        </button>

        {/* Quick Add Bar on Hover */}
        {!outOfStock && (
          <div className="absolute inset-x-3 bottom-3 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
            <button
              type="button"
              onClick={() => void addToCart(product, 1)}
              className="w-full py-2.5 px-4 bg-[#0B1F3A] text-white text-xs font-medium tracking-wide flex items-center justify-center gap-2 hover:bg-[#16325B] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Quick Add to Bag
            </button>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-col flex-1 p-4">
        <div className="flex items-center gap-1.5 text-xs text-[#0B1F3A]/60 mb-1.5 truncate">
          <span>{product.category_name || 'Collection'}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{product.fabric_type || product.subcategory_name}</span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-serif text-[16px] font-semibold text-[#0B1F3A] leading-snug hover:text-[#A68218] transition-colors line-clamp-2 mb-3"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-3 border-t border-[#F1ECE3] flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#0B1F3A]">
              {formatPKR(hasDiscount ? product.discount_price : product.price)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-[#0B1F3A]/45 line-through">
                {formatPKR(product.price)}
              </span>
            )}
          </div>
          <span className="text-[11px] text-[#0B1F3A]/55 whitespace-nowrap">
            {outOfStock ? 'Out of stock' : `${product.colors.length || 1} shade${product.colors.length === 1 ? '' : 's'}`}
          </span>
        </div>
      </div>
    </article>
  );
}
