import { useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ChevronDown,
  LogOut,
  Menu,
  PackageSearch,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../context/OrderContext';

const NAV_LINKS = [
  { to: '/', label: 'Trang chủ' },
  { to: '/gioi-thieu', label: 'Giới thiệu' },
  { to: '/san-pham', label: 'Sản phẩm' },
  { to: '/dat-hang', label: 'Đặt hàng' },
  { to: '/lien-he', label: 'Liên hệ' },
];

export function BrandLogo() {
  return (
    <Link to="/" className="flex shrink-0 flex-col leading-none">
      <span className="font-display text-2xl font-extrabold tracking-tight text-foreground">
        CERA<span className="text-primary">VE</span>
      </span>
      <span className="mt-1 text-center text-[10px] tracking-[0.4em] text-muted-foreground">
        SKINCARE
      </span>
    </Link>
  );
}

export function Header() {
  const { count } = useCart();
  const { orders } = useOrders();
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [query, setQuery] = useState('');

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      setAccountMenuOpen(false);
      toast.success('Bạn đã đăng xuất');
      navigate('/');
    } catch {
      toast.error('Không thể đăng xuất. Vui lòng thử lại.');
    } finally {
      setSigningOut(false);
    }
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    setSearchOpen(false);
    const trimmed = query.trim();
    navigate(trimmed ? `/san-pham?q=${encodeURIComponent(trimmed)}` : '/san-pham');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-background/95 backdrop-blur">
      <div className="bg-accent py-2 text-center text-xs text-accent-foreground">
        Chăm sóc dịu nhẹ. Làn da khỏe mạnh.
      </div>
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-6">
        <BrandLogo />

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `whitespace-nowrap border-b-2 py-2 text-sm transition-colors hover:text-primary ${
                  isActive
                    ? 'border-primary text-primary'
                    : 'border-transparent text-foreground'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Tìm kiếm"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="rounded-md p-2 text-foreground transition-colors hover:bg-accent"
          >
            {searchOpen ? <X className="size-4" /> : <Search className="size-4" />}
          </button>

          <Link
            to="/admin"
            aria-label="Quản trị Ads & Analytics"
            title="Quản trị Dashboard"
            className="rounded-md p-2 text-foreground transition-colors hover:bg-accent"
          >
            <BarChart3 className="size-4" />
          </Link>

          <Link
            to="/theo-doi-don-hang"
            aria-label="Theo dõi đơn hàng"
            title="Theo dõi đơn hàng"
            className="relative rounded-md p-2 text-foreground transition-colors hover:bg-accent"
          >
            <PackageSearch className="size-4" />
            {orders.length > 0 && (
              <span className="tabular-nums absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-primary">
                {orders.length}
              </span>
            )}
          </Link>

          <Link
            to="/gio-hang"
            aria-label="Giỏ hàng"
            className="relative rounded-md p-2 text-foreground transition-colors hover:bg-accent"
          >
            <ShoppingBag className="size-4" />
            {count > 0 && (
              <span className="tabular-nums absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                {count}
              </span>
            )}
          </Link>

          {loading ? (
            <span
              className="size-9 rounded-md bg-muted"
              aria-label="Đang tải tài khoản"
            />
          ) : user ? (
            <div className="relative">
              <button
                type="button"
                aria-label="Mở menu tài khoản"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="flex h-10 items-center gap-1 rounded-md px-2 text-sm outline-hidden transition-colors hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring"
              >
                <User className="size-4" />
                <span className="hidden lg:inline">Tài khoản</span>
                <ChevronDown className="hidden size-3 lg:block" />
              </button>

              {accountMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAccountMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-64 rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
                    <div className="truncate px-2 py-1.5 text-xs font-normal text-muted-foreground">
                      {user.email}
                    </div>
                    <div className="-mx-1 my-1 h-px bg-muted" />
                    <Link
                      to="/tai-khoan"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <User className="size-4" />
                      Thông tin tài khoản
                    </Link>
                    <Link
                      to="/theo-doi-don-hang"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <PackageSearch className="size-4" />
                      Theo dõi đơn hàng
                    </Link>
                    <button
                      type="button"
                      disabled={signingOut}
                      onClick={() => void handleSignOut()}
                      className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                    >
                      <LogOut className="size-4" />
                      {signingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Link
              to="/auth?redirect=/tai-khoan"
              aria-label="Đăng nhập hoặc đăng ký"
              className="flex h-10 items-center gap-2 rounded-md px-2 text-sm whitespace-nowrap transition-colors hover:bg-accent"
            >
              <User className="size-4" />
              <span className="hidden lg:inline">Đăng nhập</span>
            </Link>
          )}

          <button
            type="button"
            aria-label="Menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-md p-2 transition-colors hover:bg-accent md:hidden"
          >
            {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav className="flex flex-col border-t px-6 py-3 md:hidden">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `py-2 text-sm ${
                  isActive ? 'font-medium text-primary' : 'text-foreground'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="/theo-doi-don-hang"
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `py-2 text-sm ${
                isActive ? 'font-medium text-primary' : 'text-foreground'
              }`
            }
          >
            Theo dõi đơn hàng
          </NavLink>
          <NavLink
            to="/admin"
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `py-2 text-sm ${
                isActive ? 'font-medium text-primary' : 'text-foreground'
              }`
            }
          >
            Quản trị Dashboard
          </NavLink>
        </nav>
      )}

      {searchOpen && (
        <form
          className="mx-auto flex max-w-6xl gap-2 px-6 pb-4"
          onSubmit={handleSearchSubmit}
        >
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm sản phẩm..."
            className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:border-primary"
          />
          <button
            type="submit"
            className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tìm
          </button>
        </form>
      )}
    </header>
  );
}
