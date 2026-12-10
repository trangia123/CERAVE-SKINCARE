import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Droplets } from 'lucide-react';
import { toast } from 'sonner';
import { formatVnd, type Product } from '../data/products';
import { useCart } from '../context/CartContext';
import { useAnalytics } from '../context/AnalyticsContext';

interface ProductCardProps {
  product: Product;
  badge?: string;
}

export function ProductCard({ product, badge }: ProductCardProps) {
  const { add } = useCart();
  const { trackProductClick, trackAddToCart } = useAnalytics();
  const [imgError, setImgError] = useState(false);

  const label =
    badge ??
    (product.oldPrice
      ? `-${Math.round((1 - product.price / product.oldPrice) * 100)}%`
      : undefined);

  return (
    <div className="group flex flex-col">
      <Link
        to={`/san-pham/${product.slug}`}
        onClick={() => trackProductClick(product)}
        className="relative flex aspect-square items-center justify-center overflow-hidden rounded-md bg-product-bg"
      >
        {label && (
          <span className="absolute left-3 top-3 z-10 rounded bg-background px-2 py-1 text-[11px] font-medium text-primary">
            {label}
          </span>
        )}
        {imgError ? (
          <div className="flex flex-col items-center gap-2 p-4 text-center text-muted-foreground">
            <Droplets className="size-8 text-primary/60" />
            <span className="text-xs font-medium">{product.name}</span>
          </div>
        ) : (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
          />
        )}
      </Link>

      <p className="mt-4 text-[11px] uppercase tracking-widest text-muted-foreground">
        {product.category}
      </p>

      <Link
        to={`/san-pham/${product.slug}`}
        onClick={() => trackProductClick(product)}
        className="mt-1 min-h-10 text-sm font-medium transition-colors hover:text-primary"
      >
        {product.name}
      </Link>

      <p className="mt-2 text-xs text-muted-foreground">{product.size}</p>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex flex-col tabular-nums">
          <span className="font-display font-bold text-primary">
            {formatVnd(product.price)}
          </span>
          {product.oldPrice && (
            <span className="text-xs text-muted-foreground line-through">
              {formatVnd(product.oldPrice)}
            </span>
          )}
        </div>

        <button
          type="button"
          aria-label={`Thêm ${product.name} vào giỏ`}
          onClick={() => {
            add(product.slug);
            trackAddToCart(product, 1);
            toast.success('Đã thêm vào giỏ hàng', {
              description: product.name,
            });
          }}
          className="flex size-8 items-center justify-center rounded-md border border-input bg-background shadow-xs transition-colors hover:border-primary hover:text-primary"
        >
          <Plus className="size-4" />
        </button>
      </div>

      <Link
        to={`/san-pham/${product.slug}`}
        onClick={() => trackProductClick(product)}
        className="mt-3 rounded-md border py-2 text-center text-xs font-medium transition-colors hover:border-primary hover:text-primary"
      >
        Xem chi tiết
      </Link>
    </div>
  );
}
