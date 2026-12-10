import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  BarChart3,
  Copy,
  Eye,
  Lock,
  LogOut,
  Megaphone,
  MonitorSmartphone,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { PRODUCTS, formatVnd } from '../data/products';
import { useAnalytics } from '../context/AnalyticsContext';
import { PageHeader } from '../components/PageHeader';

type TimeRange = 'day' | 'week' | 'month' | 'all' | 'custom';
type DashboardTab = 'overview' | 'ads' | 'customers' | 'integrations';

interface ProductStatRow {
  slug: string;
  name: string;
  views: number;
  clicks: number;
  addToCarts: number;
  purchases: number;
  revenue: number;
}

interface TimeSeriesRow {
  date: string;
  visits: number;
  addToCarts: number;
  orders: number;
  revenue: number;
}

interface CampaignStatRow {
  id: string;
  name: string;
  channel: string;
  targetSlug: string;
  headline: string;
  description: string;
  budget: number;
  active: boolean;
  createdAt: string;
  impressions: number;
  clicks: number;
  ctr: number;
  orders: number;
  conversionRate: number;
  revenue: number;
}

interface CustomerRow {
  id: string;
  visitorId?: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  createdAt: string;
  updatedAt: string;
  interestedProducts: {
    slug: string;
    name: string;
    score: number;
    lastAt: string;
  }[];
  orders: {
    orderId: string;
    date: string;
    total: number;
    pay: string;
    adId?: string;
    items: { slug: string; name: string; qty: number; price: number }[];
  }[];
  totalSpent: number;
}

interface RecentEventRow {
  id: string;
  type: string;
  timestamp: string;
  path?: string;
  productName?: string;
  orderId?: string;
  adId?: string;
  revenue?: number;
}

interface DashboardPayload {
  range: string;
  summary: {
    totalVisits: number;
    uniqueVisitors: number;
    newVisitors: number;
    returningVisitors: number;
    avgTimeOnSiteSec: number;
    totalProductViews: number;
    totalProductClicks: number;
    totalAddToCarts: number;
    totalPurchases: number;
    totalRevenue: number;
    conversionRate: number;
    topProduct: ProductStatRow | null;
  };
  devices: { device: string; count: number }[];
  regions: { region: string; count: number }[];
  timeSeries: TimeSeriesRow[];
  productStats: ProductStatRow[];
  campaigns: CampaignStatRow[];
  customers: CustomerRow[];
  trackingConfig: {
    ga4MeasurementId: string;
    metaPixelId: string;
  };
  recentEvents: RecentEventRow[];
}

const AD_CHANNELS = [
  'Google Ads',
  'Facebook Ads',
  'Zalo Ads',
  'TikTok Ads',
  'Banner Nội Bộ',
] as const;

const INPUT_CLS =
  'mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-hidden focus:border-primary';

function formatDuration(seconds: number): string {
  if (seconds <= 0) return '0s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}p ${s}s` : `${s}s`;
}

function formatShortDate(iso: string): string {
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function VisitsOrdersChart({ data }: { data: TimeSeriesRow[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
        Chưa có dữ liệu lượt truy cập trong khoảng thời gian đã chọn.
      </div>
    );
  }

  const width = 680;
  const height = 220;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.visits, d.addToCarts, d.orders))
  );
  const stepX = chartW / Math.max(1, data.length);
  const barW = Math.min(28, Math.max(8, stepX * 0.42));

  const linePoints = data
    .map((d, i) => {
      const cx = padL + i * stepX + stepX / 2;
      const cy = padT + chartH - (d.orders / maxVal) * chartH;
      return `${cx},${cy}`;
    })
    .join(' ');

  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-60 w-full select-none overflow-visible"
        role="img"
        aria-label="Biểu đồ lượt truy cập và đơn hàng theo ngày"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padT + chartH - ratio * chartH;
          const val = Math.round(maxVal * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.1"
              />
              <text
                x={padL - 6}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="currentColor"
                opacity="0.55"
              >
                {val}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const x = padL + idx * stepX + (stepX - barW) / 2;
          const barH = (d.visits / maxVal) * chartH;
          const y = padT + chartH - barH;
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={d.date}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(2, barH)}
                rx={3}
                fill="#00558c"
                fillOpacity={isHovered ? 0.95 : 0.72}
              />
              {(data.length <= 10 || idx % Math.ceil(data.length / 8) === 0) && (
                <text
                  x={padL + idx * stepX + stepX / 2}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill="currentColor"
                  opacity="0.65"
                >
                  {formatShortDate(d.date)}
                </text>
              )}
            </g>
          );
        })}

        {data.length > 1 && (
          <polyline
            fill="none"
            stroke="#0ea5e9"
            strokeWidth="2.5"
            points={linePoints}
          />
        )}

        {data.map((d, idx) => {
          const cx = padL + idx * stepX + stepX / 2;
          const cy = padT + chartH - (d.orders / maxVal) * chartH;
          return (
            <circle
              key={`pt-${d.date}`}
              cx={cx}
              cy={cy}
              r={hoveredIdx === idx ? 5 : 3.5}
              fill="#0ea5e9"
              stroke="#ffffff"
              strokeWidth="1.5"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-xs bg-[#00558c]" />
            Lượt truy cập
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-full bg-[#0ea5e9]" />
            Đơn đặt hàng
          </span>
        </div>
        {hovered && (
          <span className="font-medium text-foreground tabular-nums">
            {formatShortDate(hovered.date)}: {hovered.visits} truy cập ·{' '}
            {hovered.addToCarts} thêm giỏ · {hovered.orders} đơn (
            {formatVnd(hovered.revenue)})
          </span>
        )}
      </div>
    </div>
  );
}

function BehaviorFunnelChart({
  views,
  clicks,
  addToCarts,
  purchases,
}: {
  views: number;
  clicks: number;
  addToCarts: number;
  purchases: number;
}) {
  const steps = [
    { label: 'Xem sản phẩm', value: views, color: '#00558c' },
    { label: 'Nhấn vào sản phẩm', value: clicks, color: '#0284c7' },
    { label: 'Thêm vào giỏ hàng', value: addToCarts, color: '#0ea5e9' },
    { label: 'Đặt hàng thành công', value: purchases, color: '#10b981' },
  ];
  const maxVal = Math.max(1, ...steps.map((s) => s.value));

  return (
    <div className="space-y-3">
      {steps.map((step) => {
        const pct = Math.round((step.value / maxVal) * 100);
        return (
          <div key={step.label} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-foreground">{step.label}</span>
              <span className="font-semibold tabular-nums">{step.value}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded bg-muted">
              <div
                className="h-full rounded transition-all duration-300"
                style={{
                  width: `${step.value > 0 ? Math.max(4, pct) : 0}%`,
                  backgroundColor: step.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CampaignComparisonChart({ campaigns }: { campaigns: CampaignStatRow[] }) {
  if (campaigns.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
        Tạo chiến dịch quảng cáo để xem biểu đồ chi phí và doanh thu.
      </div>
    );
  }

  const maxMoney = Math.max(
    1,
    ...campaigns.map((c) => Math.max(c.budget, c.revenue))
  );

  return (
    <div className="space-y-4">
      {campaigns.slice(0, 6).map((c) => {
        const budgetPct = Math.round((c.budget / maxMoney) * 100);
        const revPct = Math.round((c.revenue / maxMoney) * 100);
        return (
          <div key={c.id} className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">
                {c.name} ({c.channel})
              </span>
              <span className="text-muted-foreground tabular-nums">
                Chi phí: {formatVnd(c.budget)} · Doanh thu: {formatVnd(c.revenue)}
              </span>
            </div>
            <div className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded bg-muted">
                <div
                  className="h-full rounded bg-slate-400"
                  style={{ width: `${c.budget > 0 ? Math.max(3, budgetPct) : 0}%` }}
                />
              </div>
              <div className="h-2 w-full overflow-hidden rounded bg-muted">
                <div
                  className="h-full rounded bg-primary"
                  style={{ width: `${c.revenue > 0 ? Math.max(3, revPct) : 0}%` }}
                />
              </div>
            </div>
          </div>
        );
      })}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-xs bg-slate-400" />
          Chi phí quảng cáo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-xs bg-primary" />
          Doanh thu mang lại
        </span>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const {
    consent,
    ga4MeasurementId: publicGa4Id,
    metaPixelId: publicPixelId,
    dispatchedIntegrations,
    refreshPublicConfig,
  } = useAnalytics();

  // Admin auth token stays strictly in React memory (never persisted in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    configured: boolean;
    claimed: boolean;
  }>({ loading: true, configured: false, claimed: false });
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<DashboardTab>('overview');
  const [range, setRange] = useState<TimeRange>('week');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);

  // Ads creation form
  const [adName, setAdName] = useState('');
  const [adChannel, setAdChannel] = useState<string>(AD_CHANNELS[0]);
  const [adTargetSlug, setAdTargetSlug] = useState(PRODUCTS[0].slug);
  const [adHeadline, setAdHeadline] = useState('');
  const [adDesc, setAdDesc] = useState('');
  const [adBudget, setAdBudget] = useState('500000');
  const [creatingAd, setCreatingAd] = useState(false);

  // Customers CRM state
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  // Tracking config form
  const [ga4Input, setGa4Input] = useState('');
  const [pixelInput, setPixelInput] = useState('');
  const [savingTracking, setSavingTracking] = useState(false);

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((res) => res.json())
      .then((data) => {
        setAuthStatus({
          loading: false,
          configured: Boolean(data.configured),
          claimed: Boolean(data.claimed),
        });
      })
      .catch(() => {
        setAuthStatus({ loading: false, configured: false, claimed: false });
      });
  }, []);

  const fetchDashboard = useCallback(async () => {
    if (!adminToken) return;
    setLoadingData(true);
    try {
      const params = new URLSearchParams();
      if (range === 'custom') {
        if (fromDate) params.set('from', fromDate);
        if (toDate) params.set('to', toDate);
      } else {
        params.set('range', range);
      }
      const res = await fetch(`/api/admin/dashboard?${params.toString()}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        toast.error('Phiên quản trị đã hết hạn. Vui lòng đăng nhập lại.');
        return;
      }
      const data: DashboardPayload = await res.json();
      setDashboard(data);
      setGa4Input(data.trackingConfig.ga4MeasurementId);
      setPixelInput(data.trackingConfig.metaPixelId);
    } catch {
      toast.error('Không thể tải dữ liệu bảng điều khiển.');
    } finally {
      setLoadingData(false);
    }
  }, [adminToken, range, fromDate, toDate]);

  useEffect(() => {
    if (adminToken) {
      void fetchDashboard();
    }
  }, [adminToken, fetchDashboard]);

  const isFirstRunSetup = !authStatus.configured && !authStatus.claimed;

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (isFirstRunSetup) {
      if (passwordInput.length < 6) {
        setAuthError('Mật khẩu quản trị cần ít nhất 6 ký tự.');
        return;
      }
      if (passwordInput !== confirmInput) {
        setAuthError('Mật khẩu xác nhận không khớp.');
        return;
      }
    } else if (!passwordInput) {
      setAuthError('Vui lòng nhập mật khẩu quản trị.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = isFirstRunSetup ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setAuthError(data.error ?? 'Đăng nhập thất bại.');
        return;
      }
      setAdminToken(data.token);
      setAuthStatus((prev) => ({ ...prev, claimed: true }));
      setPasswordInput('');
      setConfirmInput('');
      toast.success(
        isFirstRunSetup
          ? 'Đã thiết lập mật khẩu và mở khóa bảng quản trị'
          : 'Đăng nhập quản trị thành công'
      );
    } catch {
      setAuthError('Không thể kết nối máy chủ.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleCreateAd(e: FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    if (adName.trim().length < 2) {
      toast.error('Vui lòng nhập tên chiến dịch.');
      return;
    }
    setCreatingAd(true);
    try {
      const res = await fetch('/api/admin/ads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: adName.trim(),
          channel: adChannel,
          targetSlug: adTargetSlug,
          headline: adHeadline.trim(),
          description: adDesc.trim(),
          budget: Number(adBudget) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? 'Không thể tạo chiến dịch.');
        return;
      }
      setAdName('');
      setAdHeadline('');
      setAdDesc('');
      toast.success('Đã tạo chiến dịch quảng cáo mới');
      await Promise.all([fetchDashboard(), refreshPublicConfig()]);
    } finally {
      setCreatingAd(false);
    }
  }

  async function handleToggleAd(camp: CampaignStatRow) {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/ads/${encodeURIComponent(camp.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ active: !camp.active }),
    });
    if (res.ok) {
      toast.success(camp.active ? 'Đã tạm dừng chiến dịch' : 'Đã kích hoạt chiến dịch');
      await Promise.all([fetchDashboard(), refreshPublicConfig()]);
    }
  }

  async function handleDeleteAd(id: string) {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/ads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      toast.success('Đã xóa chiến dịch quảng cáo');
      await Promise.all([fetchDashboard(), refreshPublicConfig()]);
    }
  }

  async function handleCopyAdLink(camp: CampaignStatRow) {
    const url = `${window.location.origin}/san-pham/${camp.targetSlug}?ad_id=${encodeURIComponent(camp.id)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Đã sao chép liên kết theo dõi quảng cáo');
    } catch {
      toast.info(url);
    }
  }

  async function handleSaveTrackingConfig(e: FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    setSavingTracking(true);
    try {
      const res = await fetch('/api/admin/tracking-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          ga4MeasurementId: ga4Input.trim(),
          metaPixelId: pixelInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? 'Cấu hình không hợp lệ.');
        return;
      }
      toast.success('Đã lưu cấu hình Google Analytics 4 & Meta Pixel');
      await Promise.all([fetchDashboard(), refreshPublicConfig()]);
    } finally {
      setSavingTracking(false);
    }
  }

  const filteredCustomers = useMemo(() => {
    if (!dashboard) return [];
    const q = customerSearch.trim().toLowerCase();
    if (!q) return dashboard.customers;
    return dashboard.customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [dashboard, customerSearch]);

  const selectedCustomer = useMemo(
    () =>
      filteredCustomers.find((c) => c.id === selectedCustomerId) ??
      dashboard?.customers.find((c) => c.id === selectedCustomerId) ??
      null,
    [filteredCustomers, dashboard, selectedCustomerId]
  );

  const adsTotals = useMemo(() => {
    const list = dashboard?.campaigns ?? [];
    const impressions = list.reduce((s, c) => s + c.impressions, 0);
    const clicks = list.reduce((s, c) => s + c.clicks, 0);
    const budget = list.reduce((s, c) => s + c.budget, 0);
    const orders = list.reduce((s, c) => s + c.orders, 0);
    const revenue = list.reduce((s, c) => s + c.revenue, 0);
    const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;
    const conv = clicks > 0 ? Number(((orders / clicks) * 100).toFixed(2)) : 0;
    return { impressions, clicks, budget, orders, revenue, ctr, conv };
  }, [dashboard]);

  if (authStatus.loading) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-24 text-center text-sm text-muted-foreground">
        Đang kiểm tra phiên quản trị...
      </div>
    );
  }

  if (!adminToken) {
    return (
      <>
        <PageHeader
          title="Quản trị Ads & Analytics"
          subtitle="Hệ thống theo dõi hành vi khách hàng, chiến dịch quảng cáo và dữ liệu CRM thực tế"
        />

        <section className="mx-auto max-w-md px-6 py-16">
          <form
            onSubmit={handleAuthSubmit}
            className="space-y-4 rounded-md border bg-background p-6"
          >
            <div className="flex items-center gap-2.5 text-primary">
              <Lock className="size-5" />
              <h2 className="text-lg font-bold text-foreground">
                {isFirstRunSetup
                  ? 'Thiết lập mật khẩu quản trị'
                  : 'Đăng nhập quản trị'}
              </h2>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              {isFirstRunSetup
                ? 'Tạo mật khẩu quản trị viên lần đầu để bảo vệ dữ liệu khách hàng và báo cáo quảng cáo.'
                : 'Nhập mật khẩu quản trị để truy cập số liệu hành vi khách hàng, chiến dịch quảng cáo và hồ sơ CRM.'}
            </p>

            <label className="block text-sm">
              Mật khẩu quản trị
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={isFirstRunSetup ? 'Ít nhất 6 ký tự' : 'Nhập mật khẩu'}
                className={INPUT_CLS}
              />
            </label>

            {isFirstRunSetup && (
              <label className="block text-sm">
                Xác nhận mật khẩu
                <input
                  type="password"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder="Nhập lại mật khẩu"
                  className={INPUT_CLS}
                />
              </label>
            )}

            {authError && (
              <p className="text-xs text-destructive">{authError}</p>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full rounded-md bg-primary py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {authSubmitting
                ? 'Đang xác thực...'
                : isFirstRunSetup
                  ? 'Lưu mật khẩu & Mở Dashboard'
                  : 'Mở Dashboard'}
            </button>
          </form>
        </section>
      </>
    );
  }

  const summary = dashboard?.summary;
  const maxDeviceCount = Math.max(
    1,
    ...(dashboard?.devices.map((d) => d.count) ?? [1])
  );
  const maxRegionCount = Math.max(
    1,
    ...(dashboard?.regions.map((r) => r.count) ?? [1])
  );

  return (
    <>
      <PageHeader
        title="Dashboard Quản Trị Ads & Hành Vi Khách Hàng"
        subtitle="Số liệu cập nhật trực tiếp từ hoạt động thực tế của người dùng trên website"
      />

      <section className="mx-auto max-w-6xl px-6 py-8">
        {/* Top Control & Filter Bar */}
        <div className="flex flex-col gap-4 border-b pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'overview', label: 'Tổng quan & Hành vi', icon: Activity },
                { id: 'ads', label: 'Quản lý Ads', icon: Megaphone },
                { id: 'customers', label: 'Khách hàng (CRM)', icon: Users },
                { id: 'integrations', label: 'GA4 & Meta Pixel', icon: Settings2 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'bg-background text-foreground hover:border-primary'
                  }`}
                >
                  <Icon className="size-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'day', label: 'Hôm nay' },
                { id: 'week', label: 'Tuần (7 ngày)' },
                { id: 'month', label: 'Tháng (30 ngày)' },
                { id: 'all', label: 'Tất cả' },
                { id: 'custom', label: 'Tùy chọn' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  range === opt.id
                    ? 'border-primary bg-accent text-primary'
                    : 'bg-background text-muted-foreground hover:border-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}

            {range === 'custom' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  aria-label="Từ ngày"
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                />
                <span className="text-xs text-muted-foreground">–</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  aria-label="Đến ngày"
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => void fetchDashboard()}
              disabled={loadingData}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors hover:border-primary"
            >
              <RefreshCw
                className={`size-3.5 ${loadingData ? 'animate-spin' : ''}`}
              />
              Làm mới
            </button>

            <button
              type="button"
              onClick={() => {
                setAdminToken(null);
                toast.success('Đã khóa phiên quản trị');
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
            >
              <LogOut className="size-3.5" />
              Thoát
            </button>
          </div>
        </div>

        {/* OVERVIEW & CUSTOMER BEHAVIOR TAB */}
        {tab === 'overview' && (
          <div className="mt-6 space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-md border bg-background p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Tổng lượt truy cập</span>
                  <Users className="size-4 text-primary" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                  {summary?.totalVisits ?? 0}
                </p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  {summary?.uniqueVisitors ?? 0} khách truy cập duy nhất
                </p>
              </div>

              <div className="rounded-md border bg-background p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Khách mới / Quay lại</span>
                  <TrendingUp className="size-4 text-primary" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                  {summary?.newVisitors ?? 0} / {summary?.returningVisitors ?? 0}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Phân tách theo phiên truy cập có đồng ý
                </p>
              </div>

              <div className="rounded-md border bg-background p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Thời gian TB trên website</span>
                  <Activity className="size-4 text-primary" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                  {formatDuration(summary?.avgTimeOnSiteSec ?? 0)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Đo bằng thời gian hiển thị trang thực tế
                </p>
              </div>

              <div className="rounded-md border bg-background p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Xem & Nhấn sản phẩm</span>
                  <Eye className="size-4 text-primary" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                  {summary?.totalProductViews ?? 0} xem ·{' '}
                  {summary?.totalProductClicks ?? 0} nhấn
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Lượt mở trang chi tiết và click thẻ sản phẩm
                </p>
              </div>

              <div className="rounded-md border bg-background p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Thêm giỏ hàng & Đặt hàng</span>
                  <ShoppingCart className="size-4 text-primary" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold tabular-nums">
                  {summary?.totalAddToCarts ?? 0} giỏ ·{' '}
                  {summary?.totalPurchases ?? 0} đơn
                </p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  Tỷ lệ chuyển đổi phiên: {summary?.conversionRate ?? 0}%
                </p>
              </div>

              <div className="rounded-md border bg-background p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Tổng doanh thu ghi nhận</span>
                  <BarChart3 className="size-4 text-primary" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold text-primary tabular-nums">
                  {formatVnd(summary?.totalRevenue ?? 0)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Từ các đơn đặt hàng & thanh toán thành công
                </p>
              </div>
            </div>

            {/* Top Product Spotlight */}
            <div className="rounded-md border bg-accent/40 p-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Sản phẩm được quan tâm nhiều nhất
              </p>
              {summary?.topProduct ? (
                <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-bold">
                      {summary.topProduct.name}
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                      {summary.topProduct.views} lượt xem ·{' '}
                      {summary.topProduct.clicks} lượt nhấn ·{' '}
                      {summary.topProduct.addToCarts} thêm vào giỏ ·{' '}
                      {summary.topProduct.purchases} lượt mua
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-xs text-muted-foreground">
                      Doanh thu sản phẩm
                    </span>
                    <p className="font-display text-xl font-bold text-primary tabular-nums">
                      {formatVnd(summary.topProduct.revenue)}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Chưa có tương tác sản phẩm nào được ghi nhận trong khoảng thời
                  gian này.
                </p>
              )}
            </div>

            {/* Charts Grid */}
            <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
              <div className="rounded-md border bg-background p-5">
                <h3 className="font-semibold">
                  Xu hướng truy cập & đơn hàng theo ngày
                </h3>
                <div className="mt-4">
                  <VisitsOrdersChart data={dashboard?.timeSeries ?? []} />
                </div>
              </div>

              <div className="rounded-md border bg-background p-5">
                <h3 className="font-semibold">Phễu hành vi khách hàng</h3>
                <div className="mt-4">
                  <BehaviorFunnelChart
                    views={summary?.totalProductViews ?? 0}
                    clicks={summary?.totalProductClicks ?? 0}
                    addToCarts={summary?.totalAddToCarts ?? 0}
                    purchases={summary?.totalPurchases ?? 0}
                  />
                </div>
              </div>
            </div>

            {/* Device & Region */}
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-md border bg-background p-5">
                <div className="flex items-center gap-2">
                  <MonitorSmartphone className="size-4 text-primary" />
                  <h3 className="font-semibold">Thiết bị truy cập</h3>
                </div>
                <div className="mt-4 space-y-3">
                  {(dashboard?.devices ?? []).map((row) => {
                    const pct = Math.round((row.count / maxDeviceCount) * 100);
                    return (
                      <div key={row.device} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>{row.device}</span>
                          <span className="font-semibold tabular-nums">
                            {row.count} lượt
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded bg-muted">
                          <div
                            className="h-full rounded bg-primary"
                            style={{
                              width: `${row.count > 0 ? Math.max(4, pct) : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-md border bg-background p-5">
                <h3 className="font-semibold">Khu vực truy cập</h3>
                {dashboard && dashboard.regions.length > 0 ? (
                  <div className="mt-4 space-y-3">
                    {dashboard.regions.slice(0, 6).map((row) => {
                      const pct = Math.round((row.count / maxRegionCount) * 100);
                      return (
                        <div key={row.region} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>{row.region}</span>
                            <span className="font-semibold tabular-nums">
                              {row.count} lượt
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded bg-muted">
                            <div
                              className="h-full rounded bg-[#0ea5e9]"
                              style={{
                                width: `${row.count > 0 ? Math.max(4, pct) : 0}%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Chưa ghi nhận dữ liệu khu vực truy cập.
                  </p>
                )}
              </div>
            </div>

            {/* Product Stats Table */}
            <div className="rounded-md border bg-background">
              <div className="border-b px-5 py-4">
                <h3 className="font-semibold">
                  Thống kê hành vi theo từng sản phẩm
                </h3>
              </div>
              {dashboard && dashboard.productStats.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Sản phẩm</th>
                        <th className="px-4 py-3 text-right font-medium">
                          Lượt xem
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Lượt nhấn
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Thêm giỏ
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Đã mua
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Doanh thu
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y tabular-nums">
                      {dashboard.productStats.map((row) => (
                        <tr key={row.slug} className="hover:bg-muted/20">
                          <td className="px-4 py-3 font-medium">{row.name}</td>
                          <td className="px-4 py-3 text-right">{row.views}</td>
                          <td className="px-4 py-3 text-right">{row.clicks}</td>
                          <td className="px-4 py-3 text-right">
                            {row.addToCarts}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {row.purchases}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-primary">
                            {formatVnd(row.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  Chưa có dữ liệu xem, nhấn hoặc thêm giỏ hàng cho sản phẩm nào.
                </p>
              )}
            </div>
          </div>
        )}

        {/* ADS MANAGEMENT TAB */}
        {tab === 'ads' && (
          <div className="mt-6 space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-md border bg-background p-4">
                <span className="text-xs text-muted-foreground">
                  Lượt hiển thị Ads
                </span>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                  {adsTotals.impressions}
                </p>
              </div>
              <div className="rounded-md border bg-background p-4">
                <span className="text-xs text-muted-foreground">
                  Lượt nhấp Ads
                </span>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                  {adsTotals.clicks}
                </p>
              </div>
              <div className="rounded-md border bg-background p-4">
                <span className="text-xs text-muted-foreground">
                  Tỷ lệ nhấp CTR
                </span>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                  {adsTotals.ctr}%
                </p>
              </div>
              <div className="rounded-md border bg-background p-4">
                <span className="text-xs text-muted-foreground">
                  Chi phí quảng cáo
                </span>
                <p className="mt-1 font-display text-xl font-bold tabular-nums">
                  {formatVnd(adsTotals.budget)}
                </p>
              </div>
              <div className="rounded-md border bg-background p-4">
                <span className="text-xs text-muted-foreground">
                  Doanh thu từ Ads
                </span>
                <p className="mt-1 font-display text-xl font-bold text-primary tabular-nums">
                  {formatVnd(adsTotals.revenue)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                  {adsTotals.orders} đơn · Chuyển đổi {adsTotals.conv}%
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
              <form
                onSubmit={handleCreateAd}
                className="space-y-4 rounded-md border bg-background p-5"
              >
                <h3 className="font-semibold">Tạo chiến dịch quảng cáo mới</h3>
                <p className="text-xs text-muted-foreground">
                  Chiến dịch kích hoạt sẽ hiển thị trong mục tài trợ trên Trang
                  chủ và Trang sản phẩm để đo lượt hiển thị, lượt nhấp và đơn
                  hàng thực tế.
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-medium">
                    Tên chiến dịch *
                    <input
                      value={adName}
                      onChange={(e) => setAdName(e.target.value)}
                      placeholder="VD: Chiến dịch CeraVe Hydrating"
                      className={INPUT_CLS}
                    />
                  </label>
                  <label className="text-xs font-medium">
                    Kênh quảng cáo
                    <select
                      value={adChannel}
                      onChange={(e) => setAdChannel(e.target.value)}
                      className={INPUT_CLS}
                    >
                      {AD_CHANNELS.map((ch) => (
                        <option key={ch} value={ch}>
                          {ch}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-medium">
                    Sản phẩm đích
                    <select
                      value={adTargetSlug}
                      onChange={(e) => setAdTargetSlug(e.target.value)}
                      className={INPUT_CLS}
                    >
                      {PRODUCTS.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-medium">
                    Chi phí quảng cáo (₫)
                    <input
                      type="number"
                      min={0}
                      step={50000}
                      value={adBudget}
                      onChange={(e) => setAdBudget(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </label>
                </div>

                <label className="block text-xs font-medium">
                  Tiêu đề hiển thị
                  <input
                    value={adHeadline}
                    onChange={(e) => setAdHeadline(e.target.value)}
                    placeholder="VD: Làm sạch dịu nhẹ mỗi ngày với 3 Ceramide thiết yếu"
                    className={INPUT_CLS}
                  />
                </label>

                <label className="block text-xs font-medium">
                  Mô tả ngắn
                  <input
                    value={adDesc}
                    onChange={(e) => setAdDesc(e.target.value)}
                    placeholder="Nhập mô tả hiển thị trên banner tài trợ..."
                    className={INPUT_CLS}
                  />
                </label>

                <button
                  type="submit"
                  disabled={creatingAd}
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  <Plus className="size-3.5" />
                  {creatingAd ? 'Đang tạo...' : 'Tạo chiến dịch'}
                </button>
              </form>

              <div className="rounded-md border bg-background p-5">
                <h3 className="font-semibold">
                  So sánh chi phí & doanh thu chiến dịch
                </h3>
                <div className="mt-4">
                  <CampaignComparisonChart
                    campaigns={dashboard?.campaigns ?? []}
                  />
                </div>
              </div>
            </div>

            {/* Ads Performance Table */}
            <div className="rounded-md border bg-background">
              <div className="border-b px-5 py-4">
                <h3 className="font-semibold">
                  Bảng thống kê hiệu quả quảng cáo
                </h3>
              </div>

              {dashboard && dashboard.campaigns.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Chiến dịch</th>
                        <th className="px-4 py-3 font-medium">Trạng thái</th>
                        <th className="px-4 py-3 text-right font-medium">
                          Hiển thị
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Nhấp
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          CTR
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Chi phí
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Đơn hàng
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Chuyển đổi
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Doanh thu
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Thao tác
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y tabular-nums">
                      {dashboard.campaigns.map((camp) => (
                        <tr key={camp.id} className="hover:bg-muted/20">
                          <td className="px-4 py-3">
                            <p className="font-medium text-foreground">
                              {camp.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {camp.channel} · {camp.id}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => void handleToggleAd(camp)}
                              className={`rounded border px-2 py-1 text-xs font-medium ${
                                camp.active
                                  ? 'border-primary bg-accent text-primary'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {camp.active ? 'Đang chạy' : 'Tạm dừng'}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {camp.impressions}
                          </td>
                          <td className="px-4 py-3 text-right">{camp.clicks}</td>
                          <td className="px-4 py-3 text-right">{camp.ctr}%</td>
                          <td className="px-4 py-3 text-right">
                            {formatVnd(camp.budget)}
                          </td>
                          <td className="px-4 py-3 text-right">{camp.orders}</td>
                          <td className="px-4 py-3 text-right">
                            {camp.conversionRate}%
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-primary">
                            {formatVnd(camp.revenue)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                title="Sao chép liên kết theo dõi"
                                onClick={() => void handleCopyAdLink(camp)}
                                className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-primary"
                              >
                                <Copy className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Xóa chiến dịch"
                                onClick={() => void handleDeleteAd(camp.id)}
                                className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  Chưa có chiến dịch quảng cáo nào. Hãy tạo chiến dịch ở biểu mẫu
                  phía trên.
                </p>
              )}
            </div>
          </div>
        )}

        {/* CUSTOMERS CRM TAB */}
        {tab === 'customers' && (
          <div className="mt-6 space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold">
                  Hồ sơ khách hàng ({filteredCustomers.length})
                </h2>
                <p className="text-xs text-muted-foreground">
                  Tổng hợp từ đơn đặt hàng, tài khoản đăng ký và form liên hệ
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Tìm theo tên, email, SĐT..."
                  className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-hidden focus:border-primary"
                />
              </div>
            </div>

            <div className="rounded-md border bg-background">
              {filteredCustomers.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Họ và tên</th>
                        <th className="px-4 py-3 font-medium">Email</th>
                        <th className="px-4 py-3 font-medium">Số điện thoại</th>
                        <th className="px-4 py-3 font-medium">
                          Sản phẩm quan tâm
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Số đơn
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Tổng giá trị đơn hàng
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Chi tiết
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredCustomers.map((cust) => (
                        <tr
                          key={cust.id}
                          className={`hover:bg-muted/20 ${
                            selectedCustomerId === cust.id ? 'bg-accent/50' : ''
                          }`}
                        >
                          <td className="px-4 py-3 font-medium">{cust.name}</td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {cust.email || '—'}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {cust.phone || '—'}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {cust.interestedProducts.length > 0
                              ? cust.interestedProducts
                                  .slice(0, 2)
                                  .map((p) => p.name)
                                  .join(', ')
                              : 'Chưa ghi nhận'}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {cust.orders.length}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-primary tabular-nums">
                            {formatVnd(cust.totalSpent)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedCustomerId((prev) =>
                                  prev === cust.id ? null : cust.id
                                )
                              }
                              className="text-xs font-medium text-primary hover:underline"
                            >
                              {selectedCustomerId === cust.id
                                ? 'Thu gọn'
                                : 'Xem hồ sơ'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  Chưa có hồ sơ khách hàng nào khớp tìm kiếm.
                </p>
              )}
            </div>

            {selectedCustomer && (
              <div className="rounded-md border bg-accent/30 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
                  <div>
                    <h3 className="text-lg font-bold">
                      {selectedCustomer.name}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {selectedCustomer.email || 'Chưa có email'} ·{' '}
                      {selectedCustomer.phone || 'Chưa có SĐT'} ·{' '}
                      {selectedCustomer.address || 'Chưa có địa chỉ'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-muted-foreground">
                      Tổng giá trị đơn hàng
                    </span>
                    <p className="font-display text-xl font-bold text-primary tabular-nums">
                      {formatVnd(selectedCustomer.totalSpent)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-6 lg:grid-cols-2">
                  <div>
                    <h4 className="text-sm font-semibold">
                      Sản phẩm đã quan tâm (
                      {selectedCustomer.interestedProducts.length})
                    </h4>
                    {selectedCustomer.interestedProducts.length > 0 ? (
                      <ul className="mt-3 space-y-2 text-xs">
                        {selectedCustomer.interestedProducts.map((item) => (
                          <li
                            key={item.slug}
                            className="flex items-center justify-between rounded border bg-background px-3 py-2"
                          >
                            <span className="font-medium">{item.name}</span>
                            <span className="text-muted-foreground tabular-nums">
                              Điểm quan tâm: {item.score}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Chưa có dữ liệu sản phẩm quan tâm cho khách hàng này.
                      </p>
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold">
                      Lịch sử mua hàng ({selectedCustomer.orders.length})
                    </h4>
                    {selectedCustomer.orders.length > 0 ? (
                      <ul className="mt-3 space-y-2 text-xs">
                        {selectedCustomer.orders.map((ord) => (
                          <li
                            key={ord.orderId}
                            className="rounded border bg-background p-3"
                          >
                            <div className="flex justify-between font-medium tabular-nums">
                              <span>Đơn #{ord.orderId}</span>
                              <span className="text-primary">
                                {formatVnd(ord.total)}
                              </span>
                            </div>
                            <p className="mt-1 text-muted-foreground">
                              {formatDateTime(ord.date)} · {ord.pay}
                              {ord.adId ? ` · Nguồn Ads: ${ord.adId}` : ''}
                            </p>
                            <p className="mt-1 text-foreground">
                              {ord.items
                                .map((i) => `${i.qty} × ${i.name}`)
                                .join(', ')}
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Khách hàng này chưa phát sinh đơn đặt hàng.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* GA4 & META PIXEL INTEGRATIONS TAB */}
        {tab === 'integrations' && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <form
                onSubmit={handleSaveTrackingConfig}
                className="space-y-4 rounded-md border bg-background p-5"
              >
                <h3 className="font-semibold">
                  Cấu hình Google Analytics 4 & Meta Pixel
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Hệ thống tự động nạp mã đo lường Google Analytics 4 và Meta
                  Pixel vào website khi bạn cấu hình mã hợp lệ và khách truy cập
                  đồng ý thu thập dữ liệu.
                </p>

                <label className="block text-xs font-medium">
                  Google Analytics 4 Measurement ID
                  <input
                    value={ga4Input}
                    onChange={(e) => setGa4Input(e.target.value)}
                    placeholder="VD: G-XXXXXXXXXX"
                    className={INPUT_CLS}
                  />
                </label>

                <label className="block text-xs font-medium">
                  Meta Pixel ID
                  <input
                    value={pixelInput}
                    onChange={(e) => setPixelInput(e.target.value)}
                    placeholder="VD: 123456789012345"
                    className={INPUT_CLS}
                  />
                </label>

                <button
                  type="submit"
                  disabled={savingTracking}
                  className="rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  {savingTracking ? 'Đang lưu...' : 'Lưu cấu hình tích hợp'}
                </button>
              </form>

              <div className="space-y-4 rounded-md border bg-background p-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-primary" />
                  <h3 className="font-semibold">
                    Trạng thái thực thi & Bảo mật dữ liệu
                  </h3>
                </div>

                <dl className="space-y-2.5 text-xs">
                  <div className="flex justify-between gap-4 border-b pb-2">
                    <dt className="text-muted-foreground">Google Analytics 4</dt>
                    <dd className="font-medium">
                      {publicGa4Id ? `${publicGa4Id} (Đã cấu hình)` : 'Chưa cấu hình'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b pb-2">
                    <dt className="text-muted-foreground">Meta Pixel</dt>
                    <dd className="font-medium">
                      {publicPixelId ? `${publicPixelId} (Đã cấu hình)` : 'Chưa cấu hình'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b pb-2">
                    <dt className="text-muted-foreground">
                      Đồng ý trên trình duyệt này
                    </dt>
                    <dd className="font-medium">
                      {!consent.decided
                        ? 'Chưa chọn (đang chờ xin phép)'
                        : `Phân tích: ${consent.analytics ? 'Bật' : 'Tắt'} · Quảng cáo: ${consent.marketing ? 'Bật' : 'Tắt'}`}
                    </dd>
                  </div>
                </dl>

                <div>
                  <h4 className="text-xs font-semibold">
                    Sự kiện GA4 / Pixel đã gửi trong phiên hiện tại
                  </h4>
                  {dispatchedIntegrations.length > 0 ? (
                    <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto text-xs">
                      {dispatchedIntegrations.map((ev) => (
                        <li
                          key={ev.id}
                          className="flex items-center justify-between rounded border px-2.5 py-1.5"
                        >
                          <span>
                            <span className="font-semibold text-primary">
                              {ev.platform}
                            </span>{' '}
                            · {ev.eventName} ({ev.detail})
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {formatDateTime(ev.timestamp)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Chưa có sự kiện GA4/Pixel nào được gửi (cần cấu hình ID và
                      có sự đồng ý của người dùng).
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Recent Tracked Server Events */}
            <div className="rounded-md border bg-background">
              <div className="border-b px-5 py-4">
                <h3 className="font-semibold">
                  Nhật ký hành vi gần nhất ghi nhận trên hệ thống
                </h3>
              </div>
              {dashboard && dashboard.recentEvents.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b bg-muted/40 text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">Thời gian</th>
                        <th className="px-4 py-2.5 font-medium">Loại sự kiện</th>
                        <th className="px-4 py-2.5 font-medium">Chi tiết</th>
                        <th className="px-4 py-2.5 font-medium">Chiến dịch</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y tabular-nums">
                      {dashboard.recentEvents.map((ev) => (
                        <tr key={ev.id}>
                          <td className="px-4 py-2.5 text-muted-foreground">
                            {formatDateTime(ev.timestamp)}
                          </td>
                          <td className="px-4 py-2.5 font-medium">{ev.type}</td>
                          <td className="px-4 py-2.5">
                            {ev.productName ??
                              ev.orderId ??
                              ev.path ??
                              (ev.revenue ? formatVnd(ev.revenue) : '—')}
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground">
                            {ev.adId ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  Chưa có sự kiện nào được ghi nhận trong khoảng thời gian này.
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
