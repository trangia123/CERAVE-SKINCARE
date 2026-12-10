import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, MailCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';

type SocialProvider = 'google' | 'facebook' | 'zalo';

const SOCIAL_PROVIDERS: Record<
  SocialProvider,
  {
    label: string;
    buttonLabel: string;
    defaultName: string;
    defaultEmail: string;
    defaultPhone: string;
    accentClass: string;
  }
> = {
  google: {
    label: 'Google',
    buttonLabel: 'Tiếp tục với Google',
    defaultName: 'Trần Đình Gia',
    defaultEmail: 'trandinhgia@gmail.com',
    defaultPhone: '',
    accentClass:
      'border-google-border bg-google-background text-google-foreground hover:bg-muted/60',
  },
  facebook: {
    label: 'Facebook',
    buttonLabel: 'Tiếp tục với Facebook',
    defaultName: 'Nguyễn Minh Anh',
    defaultEmail: 'minhanh.fb@ceracare.vn',
    defaultPhone: '',
    accentClass:
      'border-input bg-background text-foreground hover:border-[#1877F2] hover:bg-[#1877F2]/5',
  },
  zalo: {
    label: 'Zalo',
    buttonLabel: 'Tiếp tục với Zalo',
    defaultName: 'Khách hàng Zalo',
    defaultEmail: '0367487212@zalo.me',
    defaultPhone: '0367487212',
    accentClass:
      'border-input bg-background text-foreground hover:border-[#0068FF] hover:bg-[#0068FF]/5',
  },
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px] shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px] shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#1877F2" />
      <path
        fill="#FFFFFF"
        d="M13.5 19v-6.2h2.1l.3-2.4h-2.4V8.9c0-.7.2-1.2 1.2-1.2h1.3V5.5c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.1-3.2 3.3v1.7H8.8v2.4h2.1V19h2.6z"
      />
    </svg>
  );
}

function ZaloIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px] shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="22" height="22" rx="6" fill="#0068FF" />
      <text
        x="12"
        y="15.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="8.5"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        Zalo
      </text>
    </svg>
  );
}

function SocialProviderIcon({ provider }: { provider: SocialProvider }) {
  if (provider === 'google') return <GoogleIcon />;
  if (provider === 'facebook') return <FacebookIcon />;
  return <ZaloIcon />;
}

const INPUT_CLS =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary';

export function AuthPage() {
  const { user, loading, signIn, signUp, signInWithSocial } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const redirect = searchParams.get('redirect');
  const target =
    redirect === '/' || redirect === '/dat-hang' ? redirect : '/tai-khoan';

  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [forgotMode, setForgotMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [activeSocial, setActiveSocial] = useState<SocialProvider | null>(null);
  const [socialName, setSocialName] = useState('');
  const [socialEmail, setSocialEmail] = useState('');
  const [socialPhone, setSocialPhone] = useState('');

  useEffect(() => {
    if (!loading && user) {
      navigate(target, { replace: true });
    }
  }, [loading, user, navigate, target]);

  async function handleSignIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setSubmitting(true);
    const { error } = await signIn(
      String(form.get('email') ?? ''),
      String(form.get('password') ?? '')
    );
    setSubmitting(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Đăng nhập thành công');
    navigate(target, { replace: true });
  }

  async function handleSignUp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get('password') ?? '');
    if (password.length < 8) {
      toast.error('Mật khẩu cần có ít nhất 8 ký tự.');
      return;
    }
    if (password !== String(form.get('confirmPassword') ?? '')) {
      toast.error('Mật khẩu nhập lại chưa khớp.');
      return;
    }
    setSubmitting(true);
    const { error } = await signUp({
      email: String(form.get('email') ?? ''),
      password,
      fullName: String(form.get('fullName') ?? ''),
      nickname: String(form.get('nickname') ?? ''),
    });
    setSubmitting(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Tạo tài khoản thành công');
    navigate(target, { replace: true });
  }

  function handleForgot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResetSent(true);
  }

  function openSocialModal(provider: SocialProvider) {
    const preset = SOCIAL_PROVIDERS[provider];
    setActiveSocial(provider);
    setSocialName(preset.defaultName);
    setSocialEmail(preset.defaultEmail);
    setSocialPhone(preset.defaultPhone);
  }

  async function handleSocialSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeSocial) return;
    if (socialName.trim().length < 2) {
      toast.error('Vui lòng nhập họ tên hiển thị.');
      return;
    }
    const emailToUse =
      activeSocial === 'zalo' && !socialEmail.trim()
        ? `${socialPhone.replace(/\s/g, '') || 'zalo'}@zalo.me`
        : socialEmail.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailToUse)) {
      toast.error('Vui lòng nhập email hợp lệ.');
      return;
    }

    setSubmitting(true);
    await signInWithSocial({
      provider: activeSocial,
      email: emailToUse,
      fullName: socialName.trim(),
      phone: socialPhone.trim(),
    });
    setSubmitting(false);
    const providerLabel = SOCIAL_PROVIDERS[activeSocial].label;
    setActiveSocial(null);
    toast.success(`Đăng nhập bằng ${providerLabel} thành công`);
    navigate(target, { replace: true });
  }

  return (
    <section className="bg-accent/50 px-6 py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            Tài khoản CERAVE
          </p>
          <h1 className="mt-3 text-3xl font-extrabold">Chào mừng bạn</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Đăng nhập để quản lý hồ sơ và thông tin cá nhân.
          </p>
        </div>

        <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
          {forgotMode ? (
            <div className="p-6">
              <h2 className="text-lg font-semibold">Khôi phục mật khẩu</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Nhập email để nhận liên kết đặt lại mật khẩu.
              </p>

              <div className="mt-6">
                {resetSent ? (
                  <div className="flex items-start gap-3 rounded-md bg-accent p-4 text-sm leading-6 text-accent-foreground">
                    <MailCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                    <span>
                      Email khôi phục mô phỏng đã được ghi nhận. Bạn có thể quay
                      lại đăng nhập hoặc tạo tài khoản mới trên trình duyệt.
                    </span>
                  </div>
                ) : (
                  <form onSubmit={handleForgot} className="space-y-4">
                    <div className="space-y-2">
                      <label htmlFor="reset-email" className="text-sm font-medium">
                        Email
                      </label>
                      <input
                        id="reset-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        className={INPUT_CLS}
                      />
                    </div>
                    <button
                      type="submit"
                      className="flex h-10 w-full items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      Gửi liên kết khôi phục
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setResetSent(false);
                  }}
                  className="mt-4 w-full text-center text-sm text-primary hover:underline"
                >
                  Quay lại đăng nhập
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6">
              <div className="grid grid-cols-2 rounded-md bg-muted p-1 text-sm">
                <button
                  type="button"
                  onClick={() => setTab('signin')}
                  className={`rounded-sm py-2 font-medium transition-colors ${
                    tab === 'signin'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => setTab('signup')}
                  className={`rounded-sm py-2 font-medium transition-colors ${
                    tab === 'signup'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Đăng ký
                </button>
              </div>

              <div className="mt-6 space-y-2.5">
                {(['google', 'facebook', 'zalo'] as SocialProvider[]).map(
                  (provider) => {
                    const info = SOCIAL_PROVIDERS[provider];
                    return (
                      <button
                        key={provider}
                        type="button"
                        disabled={submitting}
                        onClick={() => openSocialModal(provider)}
                        className={`flex h-11 w-full items-center justify-center gap-2.5 rounded-md border px-4 text-sm font-medium transition-colors disabled:opacity-50 ${info.accentClass}`}
                      >
                        <SocialProviderIcon provider={provider} />
                        <span>{info.buttonLabel}</span>
                      </button>
                    );
                  }
                )}
              </div>

              <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                <span>hoặc dùng email</span>
                <span className="h-px flex-1 bg-border" />
              </div>

              {tab === 'signin' ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="signin-email" className="text-sm font-medium">
                      Email
                    </label>
                    <input
                      id="signin-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      className={INPUT_CLS}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="signin-password"
                        className="text-sm font-medium"
                      >
                        Mật khẩu
                      </label>
                      <button
                        type="button"
                        onClick={() => setForgotMode(true)}
                        className="text-xs text-primary hover:underline"
                      >
                        Quên mật khẩu?
                      </button>
                    </div>
                    <input
                      id="signin-password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      required
                      className={INPUT_CLS}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="size-4 animate-spin" />}
                    Đăng nhập
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="signup-name" className="text-sm font-medium">
                      Họ và tên
                    </label>
                    <input
                      id="signup-name"
                      name="fullName"
                      autoComplete="name"
                      minLength={2}
                      required
                      className={INPUT_CLS}
                    />
                  </div>
                  <div className="space-y-2">
                    <label
                      htmlFor="signup-nickname"
                      className="text-sm font-medium"
                    >
                      Tên riêng / biệt danh
                    </label>
                    <input
                      id="signup-nickname"
                      name="nickname"
                      autoComplete="nickname"
                      placeholder="Tên bạn muốn được gọi"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="signup-email" className="text-sm font-medium">
                      Email
                    </label>
                    <input
                      id="signup-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      className={INPUT_CLS}
                    />
                  </div>
                  <div className="space-y-2">
                    <label
                      htmlFor="signup-password"
                      className="text-sm font-medium"
                    >
                      Mật khẩu
                    </label>
                    <input
                      id="signup-password"
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      required
                      className={INPUT_CLS}
                    />
                    <p className="text-xs text-muted-foreground">
                      Tối thiểu 8 ký tự.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <label
                      htmlFor="signup-confirm"
                      className="text-sm font-medium"
                    >
                      Nhập lại mật khẩu
                    </label>
                    <input
                      id="signup-confirm"
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      required
                      className={INPUT_CLS}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="size-4 animate-spin" />}
                    Tạo tài khoản
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {activeSocial && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Đăng nhập với ${SOCIAL_PROVIDERS[activeSocial].label}`}
          onClick={() => setActiveSocial(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-lg border bg-background p-6 shadow-lg"
          >
            <button
              type="button"
              aria-label="Đóng"
              onClick={() => setActiveSocial(null)}
              className="absolute right-4 top-4 rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="size-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <SocialProviderIcon provider={activeSocial} />
              <h2 className="text-lg font-bold">
                Đăng nhập với {SOCIAL_PROVIDERS[activeSocial].label}
              </h2>
            </div>

            <p className="mt-2 rounded-md bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
              Đăng nhập mô phỏng qua {SOCIAL_PROVIDERS[activeSocial].label} cho
              tài khoản CERAVE SKINCARE. Bạn có thể giữ thông tin gợi ý hoặc
              nhập tài khoản của mình.
            </p>

            <form onSubmit={handleSocialSubmit} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="social-name" className="text-sm font-medium">
                  Tên tài khoản {SOCIAL_PROVIDERS[activeSocial].label}
                </label>
                <input
                  id="social-name"
                  value={socialName}
                  onChange={(e) => setSocialName(e.target.value)}
                  required
                  minLength={2}
                  className={INPUT_CLS}
                />
              </div>

              {activeSocial === 'zalo' ? (
                <div className="space-y-1.5">
                  <label htmlFor="social-phone" className="text-sm font-medium">
                    Số điện thoại Zalo
                  </label>
                  <input
                    id="social-phone"
                    type="tel"
                    value={socialPhone}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSocialPhone(val);
                      const cleaned = val.replace(/\s/g, '') || 'zalo';
                      setSocialEmail(`${cleaned}@zalo.me`);
                    }}
                    placeholder="Ví dụ: 0901234567"
                    required
                    className={INPUT_CLS}
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label htmlFor="social-email" className="text-sm font-medium">
                    Email {SOCIAL_PROVIDERS[activeSocial].label}
                  </label>
                  <input
                    id="social-email"
                    type="email"
                    value={socialEmail}
                    onChange={(e) => setSocialEmail(e.target.value)}
                    required
                    className={INPUT_CLS}
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveSocial(null)}
                  className="rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:border-primary"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  Tiếp tục với {SOCIAL_PROVIDERS[activeSocial].label}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
