import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Package,
  Search,
  Star,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatVnd } from '../data/products';
import {
  NEXT_ORDER_STATUS,
  ORDER_STEPS,
  PAYMENT_LABELS,
  useOrders,
  type OrderRecord,
} from '../context/OrderContext';
import { PageHeader } from '../components/PageHeader';

const SKIN_TYPE_OPTIONS = [
  'Da thường',
  'Da khô',
  'Da dầu',
  'Da hỗn hợp',
  'Da nhạy cảm',
];

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso));
}

function ReviewFormModal({
  order,
  productSlug,
  productName,
  onClose,
}: {
  order: OrderRecord;
  productSlug: string;
  productName: string;
  onClose: () => void;
}) {
  const { addReview } = useOrders();
  const [stars, setStars] = useState(5);
  const [skinType, setSkinType] = useState('Da hỗn hợp');
  const [author, setAuthor] = useState(order.name);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (author.trim().length < 2) {
      setError('Vui lòng nhập tên hiển thị.');
      return;
    }
    if (comment.trim().length < 10) {
      setError('Vui lòng viết nhận xét ít nhất 10 ký tự.');
      return;
    }

    addReview({
      orderId: order.id,
      productSlug,
      author: author.trim(),
      skinType,
      stars,
      comment: comment.trim(),
    });
    toast.success('Cảm ơn bạn đã đánh giá sản phẩm!', {
      description: productName,
    });
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Đánh giá ${productName}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-lg border bg-background p-6 shadow-lg"
      >
        <h3 className="text-lg font-bold">Đánh giá sản phẩm sau khi mua</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {productName} · Đơn hàng {order.id}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <span className="block text-sm font-medium">Mức độ hài lòng</span>
            <div className="mt-2 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`${value} sao`}
                  onClick={() => setStars(value)}
                  className="rounded p-1 text-primary transition-transform hover:scale-110"
                >
                  <Star
                    className={`size-6 ${value <= stars ? 'fill-current' : ''}`}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs text-muted-foreground">
                {stars}/5 sao
              </span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              Tên hiển thị
              <input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:border-primary"
              />
            </label>

            <label className="block text-sm">
              Loại da của bạn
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
            Nhận xét chi tiết
            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Chia sẻ cảm nhận của bạn về kết cấu, độ dịu nhẹ và hiệu quả trên da..."
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
            />
          </label>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:border-primary"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Gửi đánh giá
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function OrderTrackingPage() {
  const { orders, advanceOrderStatus, hasReviewedOrderItem } = useOrders();
  const [searchParams, setSearchParams] = useSearchParams();

  const codeParam = searchParams.get('code') ?? '';
  const [query, setQuery] = useState(codeParam);
  const [selectedId, setSelectedId] = useState<string | null>(
    codeParam || null
  );
  const [reviewTarget, setReviewTarget] = useState<{
    order: OrderRecord;
    slug: string;
    name: string;
  } | null>(null);

  useEffect(() => {
    if (codeParam) {
      setQuery(codeParam);
      setSelectedId(codeParam);
    } else if (!selectedId && orders.length > 0) {
      setSelectedId(orders[0].id);
    }
  }, [codeParam, orders, selectedId]);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredOrders = normalizedQuery
    ? orders.filter(
        (o) =>
          o.id.toLowerCase().includes(normalizedQuery) ||
          o.phone.replace(/\s/g, '').toLowerCase().includes(normalizedQuery)
      )
    : orders;

  const activeOrder =
    orders.find((o) => o.id === selectedId) ?? filteredOrders[0] ?? null;

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchParams({});
      return;
    }
    const matched = orders.find(
      (o) =>
        o.id.toLowerCase() === trimmed.toLowerCase() ||
        o.phone.replace(/\s/g, '').toLowerCase() ===
          trimmed.replace(/\s/g, '').toLowerCase()
    );
    if (matched) {
      setSelectedId(matched.id);
      setSearchParams({ code: matched.id });
    } else {
      toast.error('Không tìm thấy đơn hàng khớp với mã hoặc số điện thoại.');
    }
  }

  const currentStepIndex = activeOrder
    ? ORDER_STEPS.findIndex((s) => s.key === activeOrder.status)
    : -1;

  return (
    <>
      <PageHeader
        title="Theo dõi đơn hàng"
        subtitle="Kiểm tra trạng thái giao hàng và đánh giá sản phẩm sau khi nhận hàng."
      />

      <section className="mx-auto max-w-6xl px-6 py-12">
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập mã đơn hàng (VD: CC12345678) hoặc số điện thoại..."
              aria-label="Tìm đơn hàng"
              className="h-11 w-full rounded-md border border-input bg-background pl-10 pr-3 text-sm outline-hidden focus:border-primary"
            />
          </div>
          <button
            type="submit"
            className="h-11 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tra cứu đơn hàng
          </button>
        </form>

        {orders.length === 0 ? (
          <div className="mt-8 rounded-md border py-16 text-center">
            <Package className="mx-auto size-10 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-bold">Chưa có đơn hàng nào</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Hãy đặt một đơn hàng để theo dõi tiến trình giao hàng và gửi đánh
              giá sản phẩm.
            </p>
            <Link
              to="/san-pham"
              className="mt-6 inline-block rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Khám phá sản phẩm
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground">
                Đơn hàng gần đây ({filteredOrders.length})
              </h2>
              {filteredOrders.length === 0 ? (
                <p className="rounded-md border p-4 text-sm text-muted-foreground">
                  Không có đơn hàng phù hợp với từ khóa tìm kiếm.
                </p>
              ) : (
                <ul className="space-y-2">
                  {filteredOrders.map((order) => {
                    const stepInfo = ORDER_STEPS.find(
                      (s) => s.key === order.status
                    );
                    const isSelected = activeOrder?.id === order.id;
                    return (
                      <li key={order.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(order.id);
                            setSearchParams({ code: order.id });
                          }}
                          className={`w-full rounded-md border p-4 text-left transition-colors ${
                            isSelected
                              ? 'border-primary bg-accent'
                              : 'bg-background hover:border-primary'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-bold">
                              {order.id}
                            </span>
                            <span className="text-xs font-medium text-primary">
                              {stepInfo?.label}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatDateTime(order.createdAt)} ·{' '}
                            <span className="tabular-nums">
                              {formatVnd(order.subtotal + order.ship)}
                            </span>
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>

            {activeOrder && (
              <div className="space-y-6">
                <div className="rounded-md border p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-5">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Mã đơn hàng
                      </p>
                      <h2 className="mt-1 text-2xl font-bold">
                        {activeOrder.id}
                      </h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Đặt lúc {formatDateTime(activeOrder.createdAt)} · Cập
                        nhật {formatDateTime(activeOrder.updatedAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {NEXT_ORDER_STATUS[activeOrder.status] && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const next =
                                NEXT_ORDER_STATUS[activeOrder.status];
                              if (next) {
                                advanceOrderStatus(activeOrder.id, next);
                                const nextLabel = ORDER_STEPS.find(
                                  (s) => s.key === next
                                )?.label;
                                toast.success(
                                  `Đã cập nhật trạng thái: ${nextLabel}`
                                );
                              }
                            }}
                            className="inline-flex items-center gap-2 rounded-md border border-primary px-4 py-2 text-xs font-medium text-primary transition-colors hover:bg-accent"
                          >
                            <Truck className="size-3.5" />
                            Mô phỏng bước tiếp theo
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              advanceOrderStatus(activeOrder.id, 'delivered');
                              toast.success(
                                'Đã xác nhận nhận hàng! Bạn có thể đánh giá sản phẩm.'
                              );
                            }}
                            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                          >
                            <CheckCircle2 className="size-3.5" />
                            Đã nhận được hàng
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-4">
                    {ORDER_STEPS.map((step, idx) => {
                      const completed = idx <= currentStepIndex;
                      const isCurrent = idx === currentStepIndex;
                      return (
                        <div
                          key={step.key}
                          className={`rounded-md border p-3.5 ${
                            isCurrent
                              ? 'border-primary bg-accent'
                              : completed
                                ? 'bg-muted/60'
                                : 'opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                completed
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {completed ? (
                                <Check className="size-3.5" />
                              ) : (
                                idx + 1
                              )}
                            </span>
                            <span className="text-sm font-semibold">
                              {step.label}
                            </span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                            {step.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <dl className="mt-6 grid gap-2 border-t pt-5 text-sm sm:grid-cols-[150px_minmax(0,1fr)]">
                    <dt className="text-muted-foreground">Người nhận</dt>
                    <dd>
                      {activeOrder.name} · {activeOrder.phone}
                    </dd>
                    <dt className="text-muted-foreground">Email</dt>
                    <dd>{activeOrder.email}</dd>
                    <dt className="text-muted-foreground">Địa chỉ nhận hàng</dt>
                    <dd>{activeOrder.address}</dd>
                    <dt className="text-muted-foreground">Thanh toán</dt>
                    <dd>{PAYMENT_LABELS[activeOrder.pay]}</dd>
                    {activeOrder.note && (
                      <>
                        <dt className="text-muted-foreground">Ghi chú</dt>
                        <dd>{activeOrder.note}</dd>
                      </>
                    )}
                  </dl>
                </div>

                <div className="rounded-md border p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold">
                      Sản phẩm trong đơn ({activeOrder.lines.length})
                    </h3>
                    {activeOrder.status !== 'delivered' && (
                      <span className="text-xs text-muted-foreground">
                        Bạn có thể đánh giá sau khi đơn hàng chuyển sang trạng
                        thái Đã giao hàng.
                      </span>
                    )}
                  </div>

                  <ul className="mt-4 divide-y">
                    {activeOrder.lines.map(({ product, qty }) => {
                      const reviewed = hasReviewedOrderItem(
                        activeOrder.id,
                        product.slug
                      );
                      return (
                        <li
                          key={product.slug}
                          className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-center gap-4">
                            <img
                              src={product.image}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              className="size-16 shrink-0 rounded bg-product-bg object-contain mix-blend-multiply"
                            />
                            <div className="min-w-0">
                              <Link
                                to={`/san-pham/${product.slug}`}
                                className="text-sm font-medium hover:text-primary"
                              >
                                {product.name}
                              </Link>
                              <p className="tabular-nums text-xs text-muted-foreground">
                                {qty} × {formatVnd(product.price)} ·{' '}
                                <span className="font-semibold text-foreground">
                                  {formatVnd(product.price * qty)}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {activeOrder.status === 'delivered' ? (
                              reviewed ? (
                                <Link
                                  to={`/san-pham/${product.slug}`}
                                  className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground hover:underline"
                                >
                                  <Check className="size-3.5" />
                                  Đã đánh giá · Xem trên trang sản phẩm
                                </Link>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReviewTarget({
                                      order: activeOrder,
                                      slug: product.slug,
                                      name: product.name,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-md border border-primary px-4 py-2 text-xs font-medium text-primary transition-colors hover:bg-accent"
                                >
                                  <Star className="size-3.5" />
                                  Đánh giá sản phẩm
                                </button>
                              )
                            ) : (
                              <Link
                                to={`/san-pham/${product.slug}`}
                                className="text-xs text-primary hover:underline"
                              >
                                Xem sản phẩm
                              </Link>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-4 space-y-1 border-t pt-4 text-sm tabular-nums">
                    <div className="flex justify-between">
                      <span>Tạm tính</span>
                      <span>{formatVnd(activeOrder.subtotal)}</span>
                    </div>
                    {(activeOrder.discount ?? 0) > 0 && (
                      <div className="flex justify-between text-primary">
                        <span>
                          Ưu đãi{' '}
                          {activeOrder.promoCode
                            ? `(${activeOrder.promoCode})`
                            : ''}
                        </span>
                        <span>-{formatVnd(activeOrder.discount ?? 0)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Phí vận chuyển</span>
                      <span>
                        {activeOrder.ship
                          ? formatVnd(activeOrder.ship)
                          : 'Miễn phí'}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 font-bold">
                      <span>Tổng thanh toán</span>
                      <span className="text-primary">
                        {formatVnd(
                          Math.max(
                            0,
                            activeOrder.subtotal -
                              (activeOrder.discount ?? 0) +
                              activeOrder.ship
                          )
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {reviewTarget && (
        <ReviewFormModal
          order={reviewTarget.order}
          productSlug={reviewTarget.slug}
          productName={reviewTarget.name}
          onClose={() => setReviewTarget(null)}
        />
      )}
    </>
  );
}
