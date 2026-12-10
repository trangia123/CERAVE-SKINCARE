import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Camera, LogOut, Package, Save, User } from 'lucide-react';
import { toast } from 'sonner';
import { formatVnd } from '../data/products';
import { useAuth } from '../context/AuthContext';
import { ORDER_STEPS, useOrders } from '../context/OrderContext';

const INPUT_CLS =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary disabled:cursor-not-allowed disabled:opacity-60';

const MAX_AVATAR_BYTES = 2_097_152;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function AccountPage() {
  const { user, loading, updateProfile, signOut } = useAuth();
  const { orders } = useOrders();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth?redirect=/tai-khoan', { replace: true });
      return;
    }
    if (user) {
      setFullName(user.fullName);
      setNickname(user.nickname);
      setPhone(user.phone);
      setAddress(user.address);
      setAvatarUrl(user.avatarUrl);
    }
  }, [loading, user, navigate]);

  function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Vui lòng chọn ảnh JPG, PNG hoặc WebP.');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error('Ảnh đại diện không được vượt quá 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (dataUrl) {
        setAvatarUrl(dataUrl);
        updateProfile({ avatarUrl: dataUrl });
        toast.success('Đã cập nhật ảnh đại diện');
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      toast.error('Vui lòng nhập họ và tên.');
      return;
    }
    if (phone && !/^(0|\+84)[0-9]{9,10}$/.test(phone.replace(/\s/g, ''))) {
      toast.error('Số điện thoại không hợp lệ.');
      return;
    }
    updateProfile({
      fullName: fullName.trim(),
      nickname: nickname.trim(),
      phone: phone.trim(),
      address: address.trim(),
    });
    toast.success('Đã lưu thông tin tài khoản');
  }

  if (!user) return null;

  return (
    <section className="bg-accent/40 px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Ảnh đại diện"
              className="size-14 rounded-full border bg-muted object-cover"
            />
          ) : (
            <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <User className="size-6" />
            </span>
          )}
          <div>
            <h1 className="text-3xl font-extrabold">
              {nickname ? `Xin chào, ${nickname}` : 'Tài khoản của tôi'}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {user.email}
              {user.provider && user.provider !== 'email' && (
                <span>
                  {' '}
                  · Liên kết{' '}
                  {user.provider === 'google'
                    ? 'Google'
                    : user.provider === 'facebook'
                      ? 'Facebook'
                      : 'Zalo'}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6 text-card-foreground shadow-sm">
          <h2 className="text-lg font-semibold">Thông tin cá nhân</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Cập nhật ảnh đại diện, thông tin liên hệ và địa chỉ mặc định của
            bạn.
          </p>

          <form onSubmit={handleSave} className="mt-6 space-y-5">
            <div className="space-y-2">
              <label htmlFor="profile-avatar" className="text-sm font-medium">
                Ảnh đại diện
              </label>
              <div className="flex items-center gap-4 rounded-md border p-4">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Ảnh đại diện hiện tại"
                    className="size-16 rounded-full bg-muted object-cover"
                  />
                ) : (
                  <span className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <User className="size-7" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <input
                    id="profile-avatar"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-primary-foreground"
                  />
                  <p className="mt-2 text-xs text-muted-foreground">
                    JPG, PNG hoặc WebP, tối đa 2 MB.
                  </p>
                </div>
                <Camera className="shrink-0 text-muted-foreground" />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="profile-email" className="text-sm font-medium">
                Email đăng nhập
              </label>
              <input
                id="profile-email"
                value={user.email}
                disabled
                className={INPUT_CLS}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="profile-name" className="text-sm font-medium">
                  Họ và tên
                </label>
                <input
                  id="profile-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  required
                  className={INPUT_CLS}
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="profile-nickname"
                  className="text-sm font-medium"
                >
                  Tên riêng / biệt danh
                </label>
                <input
                  id="profile-nickname"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  autoComplete="nickname"
                  placeholder="Tên bạn muốn được gọi"
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="profile-phone" className="text-sm font-medium">
                Số điện thoại
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                placeholder="Ví dụ: 0901234567"
                className={INPUT_CLS}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="profile-address" className="text-sm font-medium">
                Địa chỉ
              </label>
              <textarea
                id="profile-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                autoComplete="street-address"
                rows={3}
                placeholder="Số nhà, đường, phường/xã, tỉnh/thành"
                className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Save className="size-4" />
                Lưu thay đổi
              </button>
              <button
                type="button"
                onClick={() => {
                  void signOut();
                  toast.success('Bạn đã đăng xuất');
                  navigate('/');
                }}
                className="inline-flex items-center gap-2 rounded-md border px-5 py-2.5 text-sm font-medium transition-colors hover:border-primary"
              >
                <LogOut className="size-4" />
                Đăng xuất
              </button>
            </div>
          </form>
        </div>

        <div className="mt-8 rounded-lg border bg-card p-6 text-card-foreground shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Package className="size-5 text-primary" />
              <h2 className="text-lg font-semibold">Đơn hàng gần đây</h2>
            </div>
            <Link
              to="/theo-doi-don-hang"
              className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
            >
              Theo dõi tất cả <ArrowRight className="size-4" />
            </Link>
          </div>

          {orders.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Bạn chưa có đơn hàng nào trên trình duyệt này.
            </p>
          ) : (
            <ul className="mt-4 divide-y">
              {orders.slice(0, 5).map((order) => {
                const statusLabel = ORDER_STEPS.find(
                  (s) => s.key === order.status
                )?.label;
                return (
                  <li
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  >
                    <div>
                      <span className="font-semibold">{order.id}</span> ·{' '}
                      <span className="text-primary">{statusLabel}</span>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {order.lines.length} sản phẩm ·{' '}
                        {formatVnd(
                          Math.max(
                            0,
                            order.subtotal -
                              (order.discount ?? 0) +
                              order.ship
                          )
                        )}
                      </p>
                    </div>
                    <Link
                      to={`/theo-doi-don-hang?code=${encodeURIComponent(order.id)}`}
                      className="rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:border-primary hover:text-primary"
                    >
                      Chi tiết & đánh giá
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
