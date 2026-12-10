import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAnalytics } from '../context/AnalyticsContext';

export function ConsentBanner() {
  const {
    consent,
    privacyModalOpen,
    setPrivacyModalOpen,
    updateConsent,
    eraseMyTrackingData,
  } = useAnalytics();

  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [marketingEnabled, setMarketingEnabled] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (privacyModalOpen) {
      setAnalyticsEnabled(consent.decided ? consent.analytics : true);
      setMarketingEnabled(consent.decided ? consent.marketing : true);
    }
  }, [privacyModalOpen, consent]);

  async function handleEraseData() {
    setDeleting(true);
    try {
      await eraseMyTrackingData();
      toast.success('Đã xóa toàn bộ dữ liệu theo dõi hành vi của bạn.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      {!consent.decided && !privacyModalOpen && (
        <div
          role="region"
          aria-label="Thông báo quyền riêng tư và thu thập dữ liệu"
          className="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 backdrop-blur"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="leading-relaxed">
                Chúng tôi chỉ thu thập dữ liệu truy cập, hành vi xem sản phẩm và
                đo lường quảng cáo (GA4 / Meta Pixel) khi có sự đồng ý của bạn.{' '}
                <Link
                  to="/chinh-sach/bao-mat"
                  className="font-medium text-primary hover:underline"
                >
                  Chính sách bảo mật
                </Link>
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => updateConsent({ analytics: false, marketing: false })}
                className="rounded-md border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary"
              >
                Từ chối
              </button>
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(true)}
                className="rounded-md border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary"
              >
                Tùy chỉnh
              </button>
              <button
                type="button"
                onClick={() => updateConsent({ analytics: true, marketing: true })}
                className="rounded-md bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Đồng ý tất cả
              </button>
            </div>
          </div>
        </div>
      )}

      {privacyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cài đặt quyền riêng tư dữ liệu"
          onClick={() => setPrivacyModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-md border bg-background p-6 shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">
                  Quyền riêng tư & Thu thập dữ liệu
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Bạn toàn quyền kiểm soát dữ liệu phân tích hành vi và quảng
                  cáo trên website.
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setPrivacyModalOpen(false)}
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="rounded-md border bg-muted/40 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">Cookie thiết yếu (Giỏ hàng & Đơn hàng)</span>
                  <span className="text-xs font-medium text-primary">Luôn bật</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Cần thiết để duy trì giỏ hàng, phiên đăng nhập và xử lý đơn đặt
                  hàng của bạn.
                </p>
              </div>

              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-md border p-3.5 hover:border-primary/60">
                <div>
                  <span className="block font-medium">
                    Phân tích hành vi & Google Analytics 4
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Ghi nhận lượt truy cập, thời gian trên trang, thiết bị và sản
                    phẩm bạn quan tâm để cải thiện trải nghiệm.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-md border p-3.5 hover:border-primary/60">
                <div>
                  <span className="block font-medium">
                    Đo lường quảng cáo & Meta Pixel
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Đo lường lượt hiển thị, lượt nhấp và hiệu quả chuyển đổi của
                    các chiến dịch quảng cáo.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={marketingEnabled}
                  onChange={(e) => setMarketingEnabled(e.target.checked)}
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
              </label>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleEraseData()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-destructive hover:underline disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                {deleting ? 'Đang xóa...' : 'Xóa dữ liệu theo dõi của tôi'}
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateConsent({ analytics: false, marketing: false })
                  }
                  className="rounded-md border px-3.5 py-2 text-xs font-medium transition-colors hover:border-primary"
                >
                  Từ chối tất cả
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateConsent({
                      analytics: analyticsEnabled,
                      marketing: marketingEnabled,
                    })
                  }
                  className="rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Lưu tùy chọn
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
