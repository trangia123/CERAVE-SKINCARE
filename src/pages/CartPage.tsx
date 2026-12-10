import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  FREE_SHIPPING_THRESHOLD,
  calcShipping,
  formatVnd,
} from '../data/products';
import { useCart } from '../context/CartContext';
import { PageHeader } from '../components/PageHeader';

export function CartPage() {
  const { lines, total, setQty, remove } = useCart();
  const shippingFee = calcShipping(total);

  return (
    <>
      <PageHeader
        title="Giỏ hàng của bạn"
        subtitle="Những lựa chọn cho chu trình chăm sóc da mỗi ngày."
      />

      <section className="mx-auto max-w-6xl px-6 py-12">
        {lines.length === 0 ? (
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
          <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
            <ul className="divide-y rounded-md border">
              {lines.map(({ product, qty }) => (
                <li
                  key={product.slug}
                  className="grid grid-cols-[80px_minmax(0,1fr)_auto] items-center gap-4 p-4"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="size-20 rounded bg-product-bg object-contain mix-blend-multiply"
                  />

                  <div className="min-w-0">
                    <Link
                      to={`/san-pham/${product.slug}`}
                      className="text-sm font-medium hover:text-primary"
                    >
                      {product.name}
                    </Link>
                    <p className="tabular-nums text-xs text-muted-foreground">
                      {product.size} · {formatVnd(product.price)}
                    </p>
                    <div className="mt-2 flex w-fit items-center rounded-md border">
                      <button
                        type="button"
                        aria-label="Giảm"
                        onClick={() => setQty(product.slug, qty - 1)}
                        className="p-1.5 transition-colors hover:text-primary"
                      >
                        <Minus className="size-3" />
                      </button>
                      <span className="tabular-nums w-8 text-center text-sm">
                        {qty}
                      </span>
                      <button
                        type="button"
                        aria-label="Tăng"
                        onClick={() => setQty(product.slug, qty + 1)}
                        className="p-1.5 transition-colors hover:text-primary"
                      >
                        <Plus className="size-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <span className="tabular-nums font-semibold text-primary">
                      {formatVnd(product.price * qty)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Xóa ${product.name}`}
                      onClick={() => {
                        remove(product.slug);
                        toast('Đã xóa khỏi giỏ hàng', {
                          description: product.name,
                        });
                      }}
                      className="text-muted-foreground transition-colors hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <aside className="h-fit rounded-md bg-accent p-6">
              <h2 className="font-bold">Tóm tắt đơn hàng</h2>

              <div className="mt-4 flex justify-between text-sm tabular-nums">
                <span>Tạm tính</span>
                <span>{formatVnd(total)}</span>
              </div>

              <div className="mt-2 flex justify-between text-sm tabular-nums">
                <span>Phí vận chuyển</span>
                <span>
                  {shippingFee === 0 ? 'Miễn phí' : formatVnd(shippingFee)}
                </span>
              </div>

              {shippingFee > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Mua thêm {formatVnd(FREE_SHIPPING_THRESHOLD - total)} để được
                  miễn phí vận chuyển.
                </p>
              )}

              <div className="mt-4 flex justify-between border-t pt-4 font-bold tabular-nums">
                <span>Tổng cộng</span>
                <span className="text-primary">
                  {formatVnd(total + shippingFee)}
                </span>
              </div>

              <Link
                to="/dat-hang"
                className="mt-6 block rounded-md bg-primary py-3 text-center text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Tiến hành đặt hàng
              </Link>
              <Link
                to="/san-pham"
                className="mt-3 block text-center text-sm text-primary hover:underline"
              >
                Tiếp tục mua sắm
              </Link>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}
