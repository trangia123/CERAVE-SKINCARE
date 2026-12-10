import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone } from 'lucide-react';
import { findProduct, formatVnd } from '../data/products';
import { useAnalytics, type ActiveAdCampaign } from '../context/AnalyticsContext';

function AdCard({ ad }: { ad: ActiveAdCampaign }) {
  const { trackAdImpression, trackAdClick } = useAnalytics();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const product = findProduct(ad.targetSlug);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5)) {
          trackAdImpression(ad.id);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ad.id, trackAdImpression]);

  if (!product) return null;

  return (
    <div
      ref={cardRef}
      className="flex flex-col justify-between gap-4 rounded-md border bg-accent/50 p-5 sm:flex-row sm:items-center"
    >
      <div className="flex items-center gap-4">
        <img
          src={product.image}
          alt={product.name}
          className="size-20 shrink-0 rounded-md bg-product-bg object-contain p-1 mix-blend-multiply"
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-primary">
            <Megaphone className="size-3.5" />
            <span>Được tài trợ · {ad.channel}</span>
          </div>
          <h3 className="mt-1 font-bold text-foreground">{ad.headline}</h3>
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
            {ad.description}
          </p>
          <p className="mt-1.5 text-xs font-semibold text-primary tabular-nums">
            {product.name} · {formatVnd(product.price)}
          </p>
        </div>
      </div>

      <Link
        to={`/san-pham/${product.slug}?ad_id=${encodeURIComponent(ad.id)}`}
        onClick={() => trackAdClick(ad.id)}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Khám phá ngay <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

export function SponsoredAdSlot({ maxItems = 2 }: { maxItems?: number }) {
  const { activeAds } = useAnalytics();
  const visibleAds = activeAds.filter((ad) => Boolean(findProduct(ad.targetSlug))).slice(0, maxItems);

  if (visibleAds.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-6 pb-12">
      <div className={`grid gap-4 ${visibleAds.length > 1 ? 'md:grid-cols-2' : ''}`}>
        {visibleAds.map((ad) => (
          <AdCard key={ad.id} ad={ad} />
        ))}
      </div>
    </section>
  );
}
