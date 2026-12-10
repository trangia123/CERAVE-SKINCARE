import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Droplets,
  Headphones,
  Leaf,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { PRODUCTS, findProduct, type Product } from '../data/products';
import { ProductCard } from '../components/ProductCard';
import { SponsoredAdSlot } from '../components/SponsoredAdSlot';

const CATEGORY_CARDS = [
  {
    name: 'Sữa rửa mặt',
    sub: 'Làm sạch dịu nhẹ',
    slug: 'hydrating',
    tint: 'bg-tint-blue',
  },
  {
    name: 'Kem dưỡng ẩm',
    sub: 'Nuôi dưỡng làn da',
    slug: 'cream',
    tint: 'bg-tint-green',
  },
  {
    name: 'Kem chống nắng',
    sub: 'Bảo vệ mỗi ngày',
    slug: 'spf-face',
    tint: 'bg-tint-yellow',
  },
  {
    name: 'Serum',
    sub: 'Chăm sóc chuyên sâu',
    slug: 'retinol',
    tint: 'bg-tint-lavender',
  },
];

const HERO_BENEFITS = [
  {
    icon: ShieldCheck,
    title: '3 ceramide thiết yếu',
    sub: 'Hỗ trợ hàng rào bảo vệ da',
  },
  {
    icon: Droplets,
    title: 'Dưỡng ẩm dịu nhẹ',
    sub: 'Chăm sóc làn da mỗi ngày',
  },
  {
    icon: Leaf,
    title: 'Chu trình tối giản',
    sub: 'Chọn đúng sản phẩm cho da',
  },
];

const TRUST_CARDS = [
  {
    icon: BadgeCheck,
    title: 'Cam kết chất lượng',
    sub: 'Thông tin sản phẩm rõ ràng, theo công bố của nhà sản xuất.',
  },
  {
    icon: Headphones,
    title: 'Tư vấn chọn sản phẩm',
    sub: 'Gợi ý theo loại da và nhu cầu qua trang Liên hệ.',
  },
  {
    icon: Truck,
    title: 'Giao hàng & đổi trả',
    sub: 'Miễn phí vận chuyển từ 500.000 ₫, đổi trả trong 7 ngày.',
  },
];

function ProductShelfSection({
  eyebrow,
  title,
  products,
  sort,
  badge,
}: {
  eyebrow: string;
  title: string;
  products: Product[];
  sort?: string;
  badge?: string;
}) {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-16">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.3em] text-primary">
            {eyebrow}
          </p>
          <h2 className="mt-3 text-3xl font-bold">{title}</h2>
        </div>
        <Link
          to={sort ? `/san-pham?sort=${encodeURIComponent(sort)}` : '/san-pham'}
          className="inline-flex shrink-0 items-center gap-2 text-sm text-primary hover:underline"
        >
          Xem tất cả <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.slug} product={product} badge={badge} />
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const featured = PRODUCTS.filter((p) => p.featured);
  const newest = PRODUCTS.filter((p) => p.isNew).slice(0, 4);
  const discounted = PRODUCTS.filter((p) => p.oldPrice).slice(0, 4);

  return (
    <>
      <section className="relative overflow-hidden">
        <img
          src="/images/collection-hero.png"
          fetchPriority="high"
          alt="Bộ sản phẩm CeraVe trên nền xanh nhạt"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div className="relative mx-auto max-w-6xl px-6 py-24 md:py-28">
          <div className="max-w-lg rounded-lg bg-background/70 p-6 backdrop-blur-sm md:bg-transparent md:p-0 md:backdrop-blur-none">
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">
              DỊU NHẸ CHO DA · VỮNG VÀNG HÀNG RÀO BẢO VỆ
            </p>
            <h1 className="mt-4 text-4xl leading-tight tracking-tight sm:text-5xl">
              <span className="font-medium">Chăm sóc đơn giản.</span>
              <br />
              <span className="font-extrabold">Làn da khỏe mạnh.</span>
            </h1>
            <p className="mt-6 max-w-md leading-relaxed text-muted-foreground">
              Khám phá các sản phẩm CeraVe với ceramide thiết yếu — đồng hành
              cùng chu trình chăm sóc da mỗi ngày của bạn.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/san-pham"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                Xem sản phẩm <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/san-pham/hydrating"
                className="rounded-md border bg-background px-6 py-2.5 text-sm font-medium shadow-sm transition-colors hover:border-primary"
              >
                Mua ngay
              </Link>
            </div>
            <p className="mt-8 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                CERAVE SKINCARE
              </span>
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl border-b px-6">
        <div className="grid gap-6 py-6 sm:grid-cols-3">
          {HERO_BENEFITS.map((item) => (
            <div
              key={item.title}
              className="flex items-center justify-center gap-4"
            >
              <item.icon className="size-6 shrink-0 text-primary" />
              <div>
                <p className="text-sm font-medium">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-16 text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-primary">
          VỀ CỬA HÀNG
        </p>
        <h2 className="mt-3 text-3xl font-bold">
          Cửa hàng chăm sóc da tối giản
        </h2>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          CERAVE SKINCARE giới thiệu các sản phẩm CeraVe cho ba bước cơ bản: làm
          sạch, dưỡng ẩm và chống nắng. Chúng tôi hướng đến trải nghiệm mua sắm
          rõ ràng, giúp bạn chọn đúng sản phẩm theo loại da.
        </p>
      </section>

      <section className="mx-auto max-w-6xl border-y px-6 py-16 text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-primary">
          TÌM ĐIỀU LÀN DA CẦN
        </p>
        <h2 className="mt-3 text-3xl font-bold">Khám phá theo danh mục</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          Từ làm sạch đến bảo vệ, chăm sóc trọn vẹn mỗi ngày.
        </p>

        <div className="mt-10 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_CARDS.map((cat) => {
            const thumb = findProduct(cat.slug)?.image;
            return (
              <Link
                key={cat.name}
                to={`/san-pham?category=${encodeURIComponent(cat.name)}`}
                className={`group grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-md p-4 transition-shadow hover:shadow-md ${cat.tint}`}
              >
                <div className="min-w-0">
                  <h3 className="font-semibold">{cat.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {cat.sub}
                  </p>
                  <ArrowRight className="mt-6 size-4 text-primary transition-transform group-hover:translate-x-1" />
                </div>
                {thumb && (
                  <img
                    src={thumb}
                    alt={cat.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="size-20 shrink-0 object-contain mix-blend-multiply"
                  />
                )}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.3em] text-primary">
              LỰA CHỌN CHO LÀN DA CỦA BẠN
            </p>
            <h2 className="mt-3 text-3xl font-bold">Sản phẩm bán chạy</h2>
          </div>
          <Link
            to="/san-pham"
            className="inline-flex shrink-0 items-center gap-2 text-sm text-primary hover:underline"
          >
            Xem tất cả <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((product) => (
            <ProductCard
              key={product.slug}
              product={product}
              badge="Bán chạy"
            />
          ))}
        </div>
      </section>

      <SponsoredAdSlot />

      <ProductShelfSection
        eyebrow="VỪA CẬP NHẬT"
        title="Sản phẩm mới"
        products={newest}
        sort="new"
        badge="Mới"
      />

      <ProductShelfSection
        eyebrow="ƯU ĐÃI MÔ PHỎNG"
        title="Sản phẩm khuyến mãi"
        products={discounted}
      />

      <section className="mx-auto max-w-6xl px-6 pb-16">
        <div className="grid gap-4 md:grid-cols-3">
          {TRUST_CARDS.map((card) => (
            <div key={card.title} className="rounded-md border p-6">
              <card.icon className="size-6 text-primary" />
              <h3 className="mt-4 font-semibold">{card.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{card.sub}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-accent">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-16 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.3em] text-primary">
              ÍT BƯỚC HƠN, CHĂM SÓC TỐT HƠN
            </p>
            <h2 className="mt-3 text-3xl font-bold">
              Hiểu làn da. Chọn điều phù hợp.
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Làm sạch, dưỡng ẩm và chống nắng là nền tảng của một chu trình
              chăm sóc da. CERAVE giúp bạn khám phá những lựa chọn phù hợp, bắt
              đầu từ nhu cầu thực sự của làn da.
            </p>
          </div>
          <Link
            to="/gioi-thieu"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-md border bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:border-primary md:self-center"
          >
            Về CERAVE <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
