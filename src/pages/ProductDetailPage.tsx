import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Expand, Minus, Plus, Star, X } from 'lucide-react';
import { toast } from 'sonner';
import { PRODUCTS, findProduct, formatVnd } from '../data/products';
import { useCart } from '../context/CartContext';
import { useOrders } from '../context/OrderContext';
import { useAnalytics } from '../context/AnalyticsContext';
import { ProductCard } from '../components/ProductCard';

const REVIEWS = [
  {
    name: 'Khách hàng A',
    skin: 'Da hỗn hợp',
    stars: 5,
    text: 'Kết cấu dễ dùng, da cảm thấy dịu và mềm hơn sau vài tuần.',
  },
  {
    name: 'Khách hàng B',
    skin: 'Da khô',
    stars: 4,
    text: 'Không hương liệu, dùng hằng ngày khá dễ chịu. Bao bì gọn gàng.',
  },
  {
    name: 'Khách hàng C',
    skin: 'Da nhạy cảm',
    stars: 5,
    text: 'Mình thử trên vùng da nhỏ trước, không thấy kích ứng nên dùng tiếp.',
  },
];

const SKIN_TYPE_OPTIONS = [
  'Da thường',
  'Da khô',
  'Da dầu',
  'Da hỗn hợp',
  'Da nhạy cảm',
];

export function ProductDetailPage() {
  const { slug = '' } = useParams();
  const product = findProduct(slug);
  const { add } = useCart();
  const { trackProductView, trackAddToCart } = useAnalytics();
  const {
    orders,
    getReviewsForProduct,
    addReview,
    hasReviewedOrderItem,
  } = useOrders();
  const navigate = useNavigate();

  const [qty, setQty] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [stars, setStars] = useState(5);
  const [skinType, setSkinType] = useState('Da hỗn hợp');
  const [author, setAuthor] = useState('');
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    setQty(1);
    setZoomOpen(false);
    window.scrollTo({ top: 0 });
  }, [slug]);

  useEffect(() => {
    if (product) {
      trackProductView(product);
    }
  }, [product?.slug, trackProductView]);

  if (!product) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-24 text-center">
        <h1 className="text-2xl font-bold">Không tìm thấy sản phẩm</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sản phẩm bạn đang tìm kiếm không tồn tại hoặc đã thay đổi đường dẫn.
        </p>
        <Link
          to="/san-pham"
          className="mt-6 inline-block rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground"
        >
          Xem tất cả sản phẩm
        </Link>
      </div>
    );
  }

  const related = PRODUCTS.filter(
    (p) => p.category === product.category && p.slug !== product.slug
  );

  const userReviews = getReviewsForProduct(product.slug);
  const allReviews = [
    ...userReviews.map((r) => ({
      id: r.id,
      name: r.author,
      skin: r.skinType,
      stars: r.stars,
      text: r.comment,
      verifiedOrderId: r.orderId,
    })),
    ...REVIEWS.map((r, idx) => ({
      id: `default-${idx}`,
      name: r.name,
      skin: r.skin,
      stars: r.stars,
      text: r.text,
      verifiedOrderId: undefined,
    })),
  ];

  const eligibleDeliveredOrder = orders.find(
    (order) =>
      order.status === 'delivered' &&
      order.lines.some((line) => line.product.slug === product.slug) &&
      !hasReviewedOrderItem(order.id, product.slug)
  );

  const pendingOrder = orders.find(
    (order) =>
      order.status !== 'delivered' &&
      order.lines.some((line) => line.product.slug === product.slug)
  );

  const avgStars = (
    allReviews.reduce((sum, r) => sum + r.stars, 0) / allReviews.length
  ).toFixed(1);

  function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!eligibleDeliveredOrder || !product) return;
    const displayName = author.trim() || eligibleDeliveredOrder.name;
    if (displayName.length < 2) {
      setReviewError('Vui lòng nhập tên hiển thị.');
      return;
    }
    if (comment.trim().length < 10) {
      setReviewError('Vui lòng viết nhận xét ít nhất 10 ký tự.');
      return;
    }

    addReview({
      orderId: eligibleDeliveredOrder.id,
      productSlug: product.slug,
      author: displayName,
      skinType,
      stars,
      comment: comment.trim(),
    });
    setComment('');
    setAuthor('');
    setReviewError('');
    setStars(5);
    toast.success('Cảm ơn bạn đã gửi đánh giá sau khi mua!');
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <nav className="text-sm text-muted-foreground">
        <Link to="/" className="hover:text-primary">
          Trang chủ
        </Link>{' '}
        /{' '}
        <Link to="/san-pham" className="hover:text-primary">
          Sản phẩm
        </Link>{' '}
        / {product.category}
      </nav>

      <div className="mt-8 grid gap-10 md:grid-cols-2">
        <div>
          <button
            type="button"
            aria-label="Xem ảnh lớn"
            onClick={() => setZoomOpen(true)}
            className="group relative flex aspect-square w-full cursor-zoom-in items-center justify-center rounded-md bg-product-bg"
          >
            <img
              src={product.image}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain mix-blend-multiply"
            />
            <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded bg-background px-2 py-1 text-xs text-muted-foreground shadow-xs">
              <Expand className="size-3" /> Phóng to
            </span>
          </button>

          {zoomOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={product.name}
              onClick={() => setZoomOpen(false)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-3xl rounded-lg border bg-product-bg p-4 shadow-lg"
              >
                <button
                  type="button"
                  aria-label="Đóng"
                  onClick={() => setZoomOpen(false)}
                  className="absolute right-4 top-4 rounded-sm bg-background/80 p-1.5 text-foreground opacity-80 transition-opacity hover:opacity-100"
                >
                  <X className="size-4" />
                </button>
                <img
                  src={product.image}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="max-h-[80vh] w-full object-contain mix-blend-multiply"
                />
              </div>
            </div>
          )}
        </div>

        <div>
          <p className="text-xs uppercase tracking-widest text-primary">
            {product.category}
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">
            {product.name}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Dung tích: {product.size}
          </p>

          <p className="mt-6 flex items-baseline gap-3 tabular-nums">
            <span className="font-display text-3xl font-bold text-primary">
              {formatVnd(product.price)}
            </span>
            {product.oldPrice && (
              <span className="text-muted-foreground line-through">
                {formatVnd(product.oldPrice)}
              </span>
            )}
          </p>

          <p className="mt-6 leading-relaxed">{product.description}</p>

          <dl className="mt-6 space-y-2 text-sm">
            <div>
              <dt className="inline font-semibold">Loại da:</dt>{' '}
              <dd className="inline">{product.skinType}</dd>
            </div>
            <div>
              <dt className="inline font-semibold">Công dụng:</dt>{' '}
              <dd className="inline">{product.benefit}</dd>
            </div>
            <div>
              <dt className="inline font-semibold">Thành phần nổi bật:</dt>{' '}
              <dd className="inline">{product.ingredients}</dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-md border">
              <button
                type="button"
                aria-label="Giảm"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3 transition-colors hover:text-primary"
              >
                <Minus className="size-4" />
              </button>
              <span className="tabular-nums w-8 text-center text-sm">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Tăng"
                onClick={() => setQty((q) => q + 1)}
                className="p-3 transition-colors hover:text-primary"
              >
                <Plus className="size-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                add(product.slug, qty);
                trackAddToCart(product, qty);
                toast.success('Đã thêm vào giỏ hàng', {
                  description: `${qty} × ${product.name}`,
                });
              }}
              className="rounded-md border border-primary px-6 py-3 text-sm font-medium text-primary transition-colors hover:bg-accent"
            >
              Thêm vào giỏ hàng
            </button>

            <button
              type="button"
              onClick={() => {
                add(product.slug, qty);
                trackAddToCart(product, qty);
                navigate('/dat-hang');
              }}
              className="rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Mua ngay
            </button>
          </div>

          <p className="mt-6 rounded-md bg-muted p-4 text-xs leading-relaxed text-muted-foreground">
            Thông tin sản phẩm mang tính chất tham khảo, không thay thế tư vấn
            y khoa. Vui lòng đọc kỹ hướng dẫn trên bao bì và thử ở một vùng da
            nhỏ trước khi sử dụng cho toàn mặt.
          </p>

          <h2 className="mt-8 text-lg font-bold">Hướng dẫn sử dụng</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {product.guide}
          </p>
        </div>
      </div>

      <section className="mt-20">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Đánh giá & nhận xét</h2>
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">
              {avgStars}/5 sao · {allReviews.length} nhận xét
            </p>
          </div>
          <Link
            to="/theo-doi-don-hang"
            className="text-sm text-primary hover:underline"
          >
            Theo dõi đơn hàng để đánh giá
          </Link>
        </div>

        {eligibleDeliveredOrder ? (
          <form
            onSubmit={handleReviewSubmit}
            className="mt-6 space-y-4 rounded-md border bg-accent/50 p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">Viết đánh giá sau khi mua</h3>
              <span className="text-xs font-medium text-primary">
                Đã xác nhận mua hàng · Đơn {eligibleDeliveredOrder.id}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`${value} sao`}
                  onClick={() => setStars(value)}
                  className="rounded p-0.5 text-primary transition-transform hover:scale-110"
                >
                  <Star
                    className={`size-5 ${value <= stars ? 'fill-current' : ''}`}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs text-muted-foreground tabular-nums">
                {stars}/5 sao
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm">
                Tên hiển thị
                <input
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder={eligibleDeliveredOrder.name}
                  className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:border-primary"
                />
              </label>

              <label className="text-sm">
                Loại da
                <select
                  value={skinType}
                  onChange={(e) => setSkinType(e.target.value)}
                  className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:border-primary"
                >
                  {SKIN_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-sm">
              Nhận xét của bạn
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Chia sẻ trải nghiệm sử dụng sản phẩm sau khi nhận hàng..."
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
              />
            </label>

            {reviewError && (
              <p className="text-xs text-destructive">{reviewError}</p>
            )}

            <button
              type="submit"
              className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Gửi đánh giá
            </button>
          </form>
        ) : (
          <p className="mt-4 rounded-md bg-muted px-4 py-3 text-xs text-muted-foreground">
            {pendingOrder ? (
              <>
                Đơn hàng{' '}
                <span className="font-semibold text-foreground">
                  {pendingOrder.id}
                </span>{' '}
                đang được xử lý. Sau khi nhận hàng, bạn có thể gửi đánh giá tại
                đây hoặc trong mục{' '}
                <Link
                  to={`/theo-doi-don-hang?code=${encodeURIComponent(pendingOrder.id)}`}
                  className="text-primary hover:underline"
                >
                  Theo dõi đơn hàng
                </Link>
                .
              </>
            ) : (
              <>
                Khách hàng đã mua và nhận sản phẩm có thể gửi đánh giá tại đây
                hoặc trong trang{' '}
                <Link
                  to="/theo-doi-don-hang"
                  className="text-primary hover:underline"
                >
                  Theo dõi đơn hàng
                </Link>
                .
              </>
            )}
          </p>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {allReviews.map((review) => (
            <div key={review.id} className="rounded-md border p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-0.5 text-primary">
                  {Array.from({ length: 5 }, (_, idx) => (
                    <Star
                      key={idx}
                      className={`size-4 ${idx < review.stars ? 'fill-current' : ''}`}
                    />
                  ))}
                </div>
                {review.verifiedOrderId && (
                  <span className="text-[11px] font-medium text-primary">
                    Đã mua hàng
                  </span>
                )}
              </div>
              <p className="mt-3 text-sm leading-relaxed">“{review.text}”</p>
              <p className="mt-3 text-xs text-muted-foreground">
                {review.name} · {review.skin}
              </p>
            </div>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="text-2xl font-bold">Sản phẩm liên quan</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
