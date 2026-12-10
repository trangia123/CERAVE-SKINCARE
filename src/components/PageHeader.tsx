interface PageHeaderProps {
  title: string;
  subtitle?: string;
}

export function PageHeader({ title, subtitle }: PageHeaderProps) {
  const cleanSubtitle =
    subtitle ===
    '01 · Giỏ hàng → 02 · Thông tin nhận hàng → 03 · Thanh toán mô phỏng'
      ? '01 · Giỏ hàng → 02 · Thông tin nhận hàng → 03 · Thanh toán'
      : subtitle;

  return (
    <section className="bg-accent">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
        {cleanSubtitle && (
          <p className="mt-3 text-muted-foreground">{cleanSubtitle}</p>
        )}
      </div>
    </section>
  );
}
