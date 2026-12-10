import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Landmark,
  QrCode,
  Smartphone,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { calcShipping, formatVnd } from '../data/products';
import { BANK_INFO } from '../data/site';
import { useCart, type CartLine } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useAnalytics } from '../context/AnalyticsContext';
import {
  PAYMENT_LABELS,
  useOrders,
  type PaymentMethod,
} from '../context/OrderContext';
import { PageHeader } from '../components/PageHeader';

const INPUT_CLS =
  'mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:border-primary aria-invalid:border-destructive';

interface PaymentOption {
  v: PaymentMethod;
  l: string;
  note?: string;
}

const PAYMENT_OPTIONS: PaymentOption[] = [
  { v: 'payoo-qr', l: 'Payoo QR Code' },
  {
    v: 'apple-samsung-pay',
    l: 'Thanh toán bằng Apple Pay / Samsung Pay',
  },
  { v: 'atm', l: 'Thanh toán bằng thẻ ATM' },
  {
    v: 'visa-master-jcb',
    l: 'Thanh toán online bằng thẻ Visa/Master/JCB',
  },
  { v: 'installment', l: 'Thanh toán trả góp' },
  {
    v: 'momo-paylater',
    l: 'Ví Trả Sau - MoMo',
    note: 'Lưu ý: dành cho khách hàng đã kích hoạt Ví Trả Sau tại MoMo',
  },
  { v: 'momo', l: 'Ví MoMo' },
  { v: 'cod', l: 'Thanh toán khi nhận hàng (COD)' },
];

function PaymentIcon({ method }: { method: PaymentMethod }) {
  if (method === 'payoo-qr') {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded border bg-background text-foreground">
        <QrCode className="size-4" />
      </span>
    );
  }
  if (method === 'apple-samsung-pay') {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded border bg-background text-foreground">
        <Smartphone className="size-4" />
      </span>
    );
  }
  if (method === 'atm') {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded border bg-background text-foreground">
        <Landmark className="size-4" />
      </span>
    );
  }
  if (method === 'visa-master-jcb') {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded border bg-background text-foreground">
        <CreditCard className="size-4" />
      </span>
    );
  }
  if (method === 'installment') {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded border bg-background text-foreground">
        <Clock className="size-4" />
      </span>
    );
  }
  if (method === 'momo-paylater') {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded bg-[#fce7f3] text-[9px] font-extrabold leading-none text-[#a50064]">
        TS
      </span>
    );
  }
  if (method === 'momo') {
    return (
      <span className="flex size-7 shrink-0 flex-col items-center justify-center rounded bg-[#a50064] text-[8px] font-bold leading-none text-white">
        <span>mo</span>
        <span>mo</span>
      </span>
    );
  }
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded border bg-background text-foreground">
      <Truck className="size-4" />
    </span>
  );
}

interface OrderFormValues {
  name: string;
  phone: string;
  email: string;
  address: string;
  note: string;
}

interface ConfirmedOrder extends OrderFormValues {
  id: string;
  lines: CartLine[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  ship: number;
  pay: PaymentMethod;
}

function validateOrder(values: OrderFormValues) {
  const errors: Partial<Record<keyof OrderFormValues, string>> = {};
  if (values.name.length < 2) {
    errors.name = 'Vui lòng nhập họ và tên người nhận.';
  }
  if (!/^(0|\+84)[0-9]{9,10}$/.test(values.phone.replace(/\s/g, ''))) {
    errors.phone = 'Số điện thoại không hợp lệ (VD: 0901234567).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = 'Email không hợp lệ.';
  }
  if (values.address.length < 8) {
    errors.address = 'Vui lòng nhập địa chỉ nhận hàng đầy đủ.';
  }
  return errors;
}

function BankTransferBox({ orderCode }: { orderCode?: string }) {
  return (
    <div className="mt-3 flex flex-col items-center gap-4 rounded-md border bg-background p-4 sm:flex-row">
      <img
        src="/images/vietqr-tran-dinh-gia.png"
        alt={`Mã QR chuyển khoản ngân hàng cho ${BANK_INFO.accountHolder}`}
        referrerPolicy="no-referrer"
        className="h-44 w-44 shrink-0 rounded-md border object-contain"
      />
      <dl className="grid w-full gap-1 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Chủ tài khoản</dt>
          <dd className="font-semibold">{BANK_INFO.accountHolder}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Số tài khoản</dt>
          <dd className="tabular-nums font-semibold">
            {BANK_INFO.accountNumber}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Ngân hàng</dt>
          <dd className="font-semibold">{BANK_INFO.bank}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Nội dung chuyển khoản</dt>
          <dd className="font-semibold">{orderCode ?? 'mã đơn hàng'}</dd>
        </div>
      </dl>
    </div>
  );
}

function calcPromoDiscount(code: string, subtotal: number): number {
  const normalized = code.trim().toUpperCase();
  if (normalized === 'CERAVE10') {
    return Math.round(subtotal * 0.1);
  }
  if (normalized === 'GIAM30K') {
    return Math.min(30_000, subtotal);
  }
  return 0;
}

export function CheckoutPage() {
  const { lines, total, clear } = useCart();
  const { user } = useAuth();
  const { addOrder } = useOrders();
  const { trackCheckoutStart, trackPurchase, syncCustomer } = useAnalytics();

  const checkoutTrackedRef = useRef(false);
  const [confirmed, setConfirmed] = useState<ConfirmedOrder | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cod');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [errors, setErrors] = useState<
    Partial<Record<keyof OrderFormValues, string>>
  >({});

  const discount = appliedPromo ? calcPromoDiscount(appliedPromo, total) : 0;
  const shippingFee = calcShipping(total);
  const finalTotal = Math.max(0, total - discount + shippingFee);

  useEffect(() => {
    if (lines.length > 0 && !confirmed && !checkoutTrackedRef.current) {
      checkoutTrackedRef.current = true;
      trackCheckoutStart(lines, finalTotal);
    }
  }, [lines, confirmed, finalTotal, trackCheckoutStart]);

  function handleApplyPromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo('');
      return;
    }
    if (calcPromoDiscount(code, total) > 0) {
      setAppliedPromo(code);
      toast.success(`Đã áp dụng mã ưu đãi ${code}`);
    } else {
      toast.error('Mã ưu đãi không hợp lệ. Thử: CERAVE10 hoặc GIAM30K');
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const values: OrderFormValues = {
      name: String(formData.get('name') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      address: String(formData.get('address') ?? '').trim(),
      note: String(formData.get('note') ?? '').trim(),
    };

    const nextErrors = validateOrder(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Vui lòng kiểm tra lại thông tin đặt hàng');
      return;
    }

    const orderData: ConfirmedOrder = {
      id: 'CC' + Date.now().toString().slice(-8),
      lines,
      subtotal: total,
      discount,
      promoCode: appliedPromo || undefined,
      ship: shippingFee,
      pay: payMethod,
      ...values,
    };

    addOrder(orderData);
    trackPurchase({
      orderId: orderData.id,
      total: finalTotal,
      items: orderData.lines,
    });
    void syncCustomer({
      name: values.name,
      email: values.email,
      phone: values.phone,
      address: values.address,
      order: {
        orderId: orderData.id,
        total: finalTotal,
        pay: payMethod,
        items: orderData.lines.map(({ product, qty }) => ({
          slug: product.slug,
          name: product.name,
          qty,
          price: product.price,
        })),
      },
    });
    setConfirmed(orderData);
    clear();
    window.scrollTo({ top: 0 });
  }

  const renderError = (field: keyof OrderFormValues) =>
    errors[field] ? (
      <span className="mt-1 block text-xs text-destructive">
        {errors[field]}
      </span>
    ) : null;

  return (
    <>
      <PageHeader
        title="Thông tin đặt hàng"
        subtitle="01 · Giỏ hàng → 02 · Thông tin nhận hàng → 03 · Thanh toán"
      />

      <section className="mx-auto max-w-6xl px-6 py-12">
        {confirmed ? (
          <div className="mx-auto max-w-2xl rounded-md border p-8">
            <div className="text-center">
              <CheckCircle2 className="mx-auto size-12 text-primary" />
              <h2 className="mt-4 text-2xl font-bold">Đặt hàng thành công</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Cảm ơn {confirmed.name}! Mã đơn hàng của bạn:{' '}
                <span className="font-semibold text-foreground">
                  {confirmed.id}
                </span>
              </p>
              <p className="mt-2 rounded-md bg-muted p-3 text-xs text-muted-foreground">
                Đây là đơn hàng mô phỏng phục vụ học tập. Chưa có giao dịch
                thanh toán thật nào được thực hiện và đơn sẽ không được giao.
              </p>
            </div>

            <dl className="mt-6 grid gap-2 text-sm sm:grid-cols-[140px_minmax(0,1fr)]">
              <dt className="text-muted-foreground">Người nhận</dt>
              <dd>{confirmed.name}</dd>
              <dt className="text-muted-foreground">Điện thoại</dt>
              <dd>{confirmed.phone}</dd>
              <dt className="text-muted-foreground">Email</dt>
              <dd>{confirmed.email}</dd>
              <dt className="text-muted-foreground">Địa chỉ</dt>
              <dd>{confirmed.address}</dd>
              {confirmed.note && (
                <>
                  <dt className="text-muted-foreground">Ghi chú</dt>
                  <dd>{confirmed.note}</dd>
                </>
              )}
              <dt className="text-muted-foreground">Thanh toán</dt>
              <dd>{PAYMENT_LABELS[confirmed.pay]} · Chưa thanh toán</dd>
            </dl>

            <ul className="mt-6 space-y-2 border-t pt-4 text-sm">
              {confirmed.lines.map(({ product, qty }) => (
                <li
                  key={product.slug}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"
                >
                  <span className="min-w-0">
                    {qty} × {product.name}
                  </span>
                  <span className="tabular-nums">
                    {formatVnd(product.price * qty)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-1 border-t pt-4 text-sm tabular-nums">
              <div className="flex justify-between">
                <span>Tạm tính</span>
                <span>{formatVnd(confirmed.subtotal)}</span>
              </div>
              {confirmed.discount > 0 && (
                <div className="flex justify-between text-primary">
                  <span>
                    Ưu đãi{' '}
                    {confirmed.promoCode ? `(${confirmed.promoCode})` : ''}
                  </span>
                  <span>-{formatVnd(confirmed.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Phí vận chuyển</span>
                <span>
                  {confirmed.ship ? formatVnd(confirmed.ship) : 'Miễn phí'}
                </span>
              </div>
              <div className="flex justify-between font-bold">
                <span>Tổng thanh toán</span>
                <span className="text-primary">
                  {formatVnd(
                    Math.max(
                      0,
                      confirmed.subtotal - confirmed.discount + confirmed.ship
                    )
                  )}
                </span>
              </div>
            </div>

            {confirmed.pay === 'payoo-qr' && (
              <div className="mt-6 border-t pt-4">
                <h3 className="text-sm font-bold">
                  Hướng dẫn quét mã QR thanh toán
                </h3>
                <BankTransferBox orderCode={confirmed.id} />
              </div>
            )}

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to={`/theo-doi-don-hang?code=${encodeURIComponent(confirmed.id)}`}
                className="rounded-md border border-primary px-6 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-accent"
              >
                Theo dõi đơn hàng
              </Link>
              <Link
                to="/"
                className="rounded-md border px-6 py-2.5 text-sm font-medium transition-colors hover:border-primary"
              >
                Về trang chủ
              </Link>
              <Link
                to="/san-pham"
                className="rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Tiếp tục mua sắm
              </Link>
            </div>
          </div>
        ) : lines.length === 0 ? (
          <div className="rounded-md border py-16 text-center">
            <h2 className="text-xl font-bold">Giỏ hàng đang trống</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Chọn sản phẩm cho chu trình chăm sóc da của bạn.
            </p>
            <Link
              to="/san-pham"
              className="mt-6 inline-block rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Khám phá sản phẩm
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="grid gap-10 lg:grid-cols-[1fr_360px]"
          >
            <div className="space-y-8">
              <div>
                <h2 className="text-lg font-bold">Thông tin nhận hàng</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm">
                    Họ và tên người nhận *
                    <input
                      name="name"
                      defaultValue={user?.fullName ?? ''}
                      aria-invalid={!!errors.name}
                      className={INPUT_CLS}
                    />
                    {renderError('name')}
                  </label>

                  <label className="text-sm">
                    Số điện thoại *
                    <input
                      name="phone"
                      type="tel"
                      defaultValue={user?.phone ?? ''}
                      aria-invalid={!!errors.phone}
                      className={INPUT_CLS}
                    />
                    {renderError('phone')}
                  </label>

                  <label className="text-sm sm:col-span-2">
                    Email *
                    <input
                      name="email"
                      type="email"
                      defaultValue={user?.email ?? ''}
                      aria-invalid={!!errors.email}
                      className={INPUT_CLS}
                    />
                    {renderError('email')}
                  </label>

                  <label className="text-sm sm:col-span-2">
                    Địa chỉ nhận hàng *
                    <input
                      name="address"
                      defaultValue={user?.address ?? ''}
                      aria-invalid={!!errors.address}
                      placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
                      className={INPUT_CLS}
                    />
                    {renderError('address')}
                  </label>

                  <label className="text-sm sm:col-span-2">
                    Ghi chú đơn hàng
                    <textarea
                      name="note"
                      rows={3}
                      className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
                    />
                  </label>
                </div>
              </div>

              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">
                  Chọn hình thức thanh toán
                </h2>

                <div className="mt-4 divide-y rounded-md border bg-background">
                  {PAYMENT_OPTIONS.map((option) => {
                    const selected = payMethod === option.v;
                    return (
                      <label
                        key={option.v}
                        className={`flex cursor-pointer items-start gap-3.5 px-4 py-3.5 transition-colors ${
                          selected ? 'bg-accent/60' : 'hover:bg-muted/40'
                        }`}
                      >
                        <input
                          type="radio"
                          name="pay"
                          value={option.v}
                          checked={selected}
                          onChange={() => setPayMethod(option.v)}
                          className="mt-1.5 size-4 shrink-0 accent-primary"
                        />
                        <PaymentIcon method={option.v} />
                        <span className="min-w-0 flex-1 pt-0.5">
                          <span className="block text-sm font-medium text-foreground">
                            {option.l}
                          </span>
                          {option.note && (
                            <span className="mt-1 block text-xs italic text-muted-foreground">
                              {option.note}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {payMethod === 'payoo-qr' && <BankTransferBox />}
              </div>

              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">
                  Áp dụng ưu đãi
                </h2>
                <div className="mt-3 flex gap-2">
                  <input
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Nhập mã giảm giá (VD: CERAVE10, GIAM30K)"
                    aria-label="Mã giảm giá"
                    className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="h-10 rounded-md border border-primary px-5 text-sm font-medium text-primary transition-colors hover:bg-accent"
                  >
                    Áp dụng
                  </button>
                </div>
                {appliedPromo && (
                  <p className="mt-2 text-xs text-primary">
                    Đang áp dụng mã{' '}
                    <span className="font-semibold">{appliedPromo}</span> (-
                    {formatVnd(discount)})
                  </p>
                )}
              </div>
            </div>

            <aside className="h-fit rounded-md bg-accent p-6">
              <h2 className="font-bold">Đơn hàng ({lines.length})</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {lines.map(({ product, qty }) => (
                  <li
                    key={product.slug}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"
                  >
                    <span className="min-w-0">
                      {qty} × {product.name}
                    </span>
                    <span className="tabular-nums">
                      {formatVnd(product.price * qty)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 space-y-2 border-t pt-4 text-sm tabular-nums">
                <div className="flex justify-between">
                  <span>Tạm tính</span>
                  <span>{formatVnd(total)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-primary">
                    <span>Ưu đãi ({appliedPromo})</span>
                    <span>-{formatVnd(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Phí vận chuyển</span>
                  <span>
                    {shippingFee ? formatVnd(shippingFee) : 'Miễn phí'}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex justify-between border-t pt-4 font-bold tabular-nums">
                <span>Tổng thanh toán</span>
                <span className="text-primary">{formatVnd(finalTotal)}</span>
              </div>

              <button
                type="submit"
                className="mt-6 w-full rounded-md bg-primary py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Xác nhận đặt hàng
              </button>
            </aside>
          </form>
        )}
      </section>
    </>
  );
}
