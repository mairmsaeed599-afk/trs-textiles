import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { formatPKR } from '../api';
import { useStore } from '../context/StoreContext';
import { ProductShareButton } from './ProductShareButton';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useStore();
  const hasDiscount = product.discount_price !== null && product.discount_price < product.price;
  const outOfStock = product.stock_quantity <= 0;

  return (
    <article className="group flex flex-col bg-white transition-transform duration-200 hover:-translate-y-0.5">
      {/* Portrait Image Frame */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F1ECE3]">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={Array.isArray(product.images) ? product.images[0] : ''}
            alt={product.name}
            fallbackLabel={product.fabric_type}
            className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        {outOfStock && (
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/95 text-[#0B1F3A] border border-[#0B1F3A]/15 flex items-center justify-center text-[10px] font-bold uppercase tracking-wider text-center leading-tight shadow-sm">
            Sold
            <br />
            Out
          </div>
        )}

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

      {/* Centered Title & Price */}
      <div className="flex flex-col items-center text-center pt-3.5 pb-2 px-2">
        <Link
          to={`/product/${product.slug}`}
          className="text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.04em] text-[#111827] hover:text-[#A68218] transition-colors line-clamp-2"
        >
          {product.name}
        </Link>

        <div className="mt-1.5 flex flex-wrap items-baseline justify-center gap-2 tabular-nums">
          <span className="text-[13px] sm:text-[14px] font-medium text-[#C62828]">
            {formatPKR(hasDiscount ? product.discount_price : product.price)}
          </span>
          {hasDiscount && (
            <span className="text-[12px] text-[#6B7280] line-through">
              {formatPKR(product.price)}
            </span>
          )}
        </div>
        <ProductShareButton
          productId={(product as any).id ?? (product as any)._id}
          slug={(product as any).slug}
          title={product.name}
          initialShareCount={(product as any).share_count || 0}
        />
      </div>
    </article>
  );
}
