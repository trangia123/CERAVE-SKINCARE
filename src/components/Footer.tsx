import { Link } from 'react-router-dom';
import { POLICIES, TEAM_INFO } from '../data/site';
import { useAnalytics } from '../context/AnalyticsContext';

export function Footer() {
  const { setPrivacyModalOpen } = useAnalytics();
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 text-sm sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.3fr]">
        <div className="space-y-4 text-muted-foreground">
          <div className="font-display text-lg font-extrabold text-foreground">
            CERA<span className="text-primary">VE</span>
            <div className="text-[10px] font-normal tracking-[0.4em] text-muted-foreground">
              SKINCARE
            </div>
          </div>
          <p>
            Chăm sóc da bắt đầu từ những điều giản đơn. Khám phá sản phẩm CeraVe
            phù hợp với làn da của bạn.
          </p>
          <p>
            Cam kết 100% sản phẩm chính hãng, nguồn gốc minh bạch và tư vấn tận
            tâm cho từng loại da.
          </p>
          <ul className="space-y-1">
            <li>Email: {TEAM_INFO.email}</li>
            <li>Điện thoại: {TEAM_INFO.phone}</li>
            <li>Địa chỉ: {TEAM_INFO.address}</li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-foreground">Liên kết nhanh</h3>
          <ul className="space-y-3 text-muted-foreground">
            <li>
              <Link to="/" className="hover:text-primary">
                Trang chủ
              </Link>
            </li>
            <li>
              <Link to="/gioi-thieu" className="hover:text-primary">
                Giới thiệu cửa hàng
              </Link>
            </li>
            <li>
              <Link to="/san-pham" className="hover:text-primary">
                Tất cả sản phẩm
              </Link>
            </li>
            <li>
              <Link to="/gio-hang" className="hover:text-primary">
                Giỏ hàng
              </Link>
            </li>
            <li>
              <Link to="/dat-hang" className="hover:text-primary">
                Đặt hàng
              </Link>
            </li>
            <li>
              <Link to="/theo-doi-don-hang" className="hover:text-primary">
                Theo dõi đơn hàng
              </Link>
            </li>
            <li>
              <Link to="/lien-he" className="hover:text-primary">
                Liên hệ
              </Link>
            </li>
            <li>
              <Link to="/admin" className="hover:text-primary">
                Quản trị Ads & Analytics
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(true)}
                className="text-left hover:text-primary"
              >
                Cài đặt quyền riêng tư
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-foreground">
            Chính sách mua hàng
          </h3>
          <ul className="space-y-3 text-muted-foreground">
            {POLICIES.map((p) => (
              <li key={p.slug}>
                <Link
                  to={`/chinh-sach/${p.slug}`}
                  className="hover:text-primary"
                >
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-foreground">
            Thông tin học phần
          </h3>
          <ul className="space-y-2 text-muted-foreground">
            <li>Nhóm: {TEAM_INFO.name}</li>
            <li>Môn học: {TEAM_INFO.course}</li>
            <li>Giảng viên: {TEAM_INFO.lecturer}</li>
            <li>
              Thành viên:
              <ol className="mt-1 grid list-decimal grid-cols-1 gap-x-6 pl-5 text-xs leading-6 sm:grid-cols-2 lg:grid-cols-1">
                {TEAM_INFO.members.map((member) => (
                  <li key={member}>{member}</li>
                ))}
              </ol>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 border-t px-6 py-5 text-xs text-muted-foreground sm:flex-row">
        <span>© 2026 CERAVE SKINCARE</span>
        <span>Đơn giản trong chăm sóc. Bền vững cho làn da.</span>
      </div>
    </footer>
  );
}
