import { type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CATEGORIES,
  PRICE_RANGES,
  PRODUCTS,
  filterProducts,
} from '../data/products';
import { PageHeader } from '../components/PageHeader';
import { ProductCard } from '../components/ProductCard';
import { SponsoredAdSlot } from '../components/SponsoredAdSlot';

const CONTROL_CLS =
  'h-10 rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:border-primary';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const price = searchParams.get('price') ?? '';
  const sort = searchParams.get('sort') ?? '';

  const filtered = filterProducts(PRODUCTS, { q, category, price, sort });
  const tabs = ['', ...CATEGORIES];

  function updateQuery(patch: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v) {
        next.set(k, v);
      } else {
        next.delete(k);
      }
    }
    setSearchParams(next);
  }

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    updateQuery({ q: String(formData.get('q') ?? '').trim() });
  }

  return (
    <>
      <PageHeader
        title="Sản phẩm chăm sóc da"
        subtitle="Những điều thiết yếu cho một làn da khỏe mạnh."
      />

      <section className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-wrap gap-2">
          {tabs.map((cat) => (
            <button
              key={cat || 'all'}
              type="button"
              onClick={() => updateQuery({ category: cat })}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                category === cat
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-background hover:border-primary'
              }`}
            >
              {cat || 'Tất cả sản phẩm'}
            </button>
          ))}
        </div>

        <form
          className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
          onSubmit={handleSearchSubmit}
        >
          <input
            key={q}
            name="q"
            defaultValue={q}
            placeholder="Tìm theo tên sản phẩm..."
            aria-label="Tìm sản phẩm"
            className={CONTROL_CLS}
          />
          <select
            aria-label="Mức giá"
            value={price}
            onChange={(e) => updateQuery({ price: e.target.value })}
            className={CONTROL_CLS}
          >
            <option value="">Mọi mức giá</option>
            {PRICE_RANGES.map((range) => (
              <option key={range.id} value={range.id}>
                {range.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Sắp xếp"
            value={sort}
            onChange={(e) => updateQuery({ sort: e.target.value })}
            className={CONTROL_CLS}
          >
            <option value="">Sắp xếp mặc định</option>
            <option value="new">Sản phẩm mới</option>
            <option value="price-asc">Giá tăng dần</option>
            <option value="price-desc">Giá giảm dần</option>
          </select>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span className="tabular-nums">
            {filtered.length} sản phẩm
            {(q || price || category) && (
              <>
                {' '}
                ·{' '}
                <Link to="/san-pham" className="text-primary hover:underline">
                  Xóa bộ lọc
                </Link>
              </>
            )}
          </span>
        </div>

        {filtered.length === 0 ? (
          <p className="py-20 text-center text-muted-foreground">
            Không tìm thấy sản phẩm phù hợp.
          </p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((product) => (
              <ProductCard
                key={product.slug}
                product={product}
                badge={product.isNew && !product.oldPrice ? 'Mới' : undefined}
              />
            ))}
          </div>
        )}
      </section>

      <SponsoredAdSlot />
    </>
  );
}
