import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

type DeviceType = 'Desktop' | 'Mobile' | 'Tablet';
type AnalyticsEventType =
  | 'page_view'
  | 'product_view'
  | 'product_click'
  | 'add_to_cart'
  | 'checkout_start'
  | 'purchase'
  | 'ad_impression'
  | 'ad_click';

type AdChannel =
  | 'Google Ads'
  | 'Facebook Ads'
  | 'Zalo Ads'
  | 'TikTok Ads'
  | 'Banner Nội Bộ';

interface VisitorRecord {
  id: string;
  firstSeen: string;
  lastSeen: string;
  totalVisits: number;
  totalDurationSec: number;
  device: DeviceType;
  region: string;
}

interface SessionRecord {
  id: string;
  visitorId: string;
  startedAt: string;
  lastActiveAt: string;
  durationSec: number;
  isReturning: boolean;
  device: DeviceType;
  region: string;
  adId?: string;
}

interface AnalyticsEventRecord {
  id: string;
  type: AnalyticsEventType;
  timestamp: string;
  visitorId: string;
  sessionId: string;
  path?: string;
  productSlug?: string;
  productName?: string;
  qty?: number;
  price?: number;
  orderId?: string;
  revenue?: number;
  adId?: string;
}

interface AdCampaignRecord {
  id: string;
  name: string;
  channel: AdChannel;
  targetSlug: string;
  headline: string;
  description: string;
  budget: number;
  active: boolean;
  createdAt: string;
}

interface CustomerInterest {
  slug: string;
  name: string;
  score: number;
  lastAt: string;
}

interface CustomerOrderSummary {
  orderId: string;
  date: string;
  total: number;
  pay: string;
  adId?: string;
  items: { slug: string; name: string; qty: number; price: number }[];
}

interface CustomerRecord {
  id: string;
  visitorId?: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  createdAt: string;
  updatedAt: string;
  interestedProducts: CustomerInterest[];
  orders: CustomerOrderSummary[];
  totalSpent: number;
}

interface AnalyticsStore {
  adminAuth: {
    passwordHash?: string;
    salt?: string;
  };
  trackingConfig: {
    ga4MeasurementId: string;
    metaPixelId: string;
  };
  visitors: Record<string, VisitorRecord>;
  sessions: SessionRecord[];
  events: AnalyticsEventRecord[];
  campaigns: AdCampaignRecord[];
  customers: CustomerRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'analytics-store.json');
const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const VALID_EVENT_TYPES = new Set<string>([
  'page_view',
  'product_view',
  'product_click',
  'add_to_cart',
  'checkout_start',
  'purchase',
  'ad_impression',
  'ad_click',
]);

const VALID_CHANNELS = new Set<string>([
  'Google Ads',
  'Facebook Ads',
  'Zalo Ads',
  'TikTok Ads',
  'Banner Nội Bộ',
]);

function createEmptyStore(): AnalyticsStore {
  return {
    adminAuth: {},
    trackingConfig: {
      ga4MeasurementId: (process.env.VITE_GA4_MEASUREMENT_ID ?? '').trim(),
      metaPixelId: (process.env.VITE_META_PIXEL_ID ?? '').trim(),
    },
    visitors: {},
    sessions: [],
    events: [],
    campaigns: [],
    customers: [],
  };
}

function loadStore(): AnalyticsStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = createEmptyStore();
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    const fallback = createEmptyStore();
    return {
      adminAuth: parsed?.adminAuth ?? fallback.adminAuth,
      trackingConfig: {
        ga4MeasurementId:
          parsed?.trackingConfig?.ga4MeasurementId ??
          fallback.trackingConfig.ga4MeasurementId,
        metaPixelId:
          parsed?.trackingConfig?.metaPixelId ??
          fallback.trackingConfig.metaPixelId,
      },
      visitors: parsed?.visitors ?? {},
      sessions: Array.isArray(parsed?.sessions) ? parsed.sessions : [],
      events: Array.isArray(parsed?.events) ? parsed.events : [],
      campaigns: Array.isArray(parsed?.campaigns) ? parsed.campaigns : [],
      customers: Array.isArray(parsed?.customers) ? parsed.customers : [],
    };
  } catch {
    return createEmptyStore();
  }
}

let store: AnalyticsStore = loadStore();
let writeChain: Promise<void> = Promise.resolve();

function persistStore() {
  const snapshot = JSON.stringify(store, null, 2);
  writeChain = writeChain
    .then(async () => {
      if (!fs.existsSync(DATA_DIR)) {
        await fs.promises.mkdir(DATA_DIR, { recursive: true });
      }
      const tmp = `${STORE_PATH}.tmp`;
      await fs.promises.writeFile(tmp, snapshot, 'utf8');
      await fs.promises.rename(tmp, STORE_PATH);
    })
    .catch((err) => {
      console.error('Failed to persist analytics store:', err);
    });
}

function cleanStr(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanNum(val: unknown, min = 0, max = 1_000_000_000): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function detectDevice(req: Request, clientDevice?: unknown): DeviceType {
  if (
    clientDevice === 'Desktop' ||
    clientDevice === 'Mobile' ||
    clientDevice === 'Tablet'
  ) {
    return clientDevice;
  }
  const ua = String(req.headers['user-agent'] ?? '').toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua)) return 'Tablet';
  if (/mobile|iphone|ipod|android/.test(ua)) return 'Mobile';
  return 'Desktop';
}

function detectRegion(req: Request, clientTimezone?: unknown): string {
  const tz = cleanStr(clientTimezone, 80);
  const countryHeader = cleanStr(
    req.headers['cf-ipcountry'] ?? req.headers['x-appengine-country'],
    16
  );
  if (tz === 'Asia/Ho_Chi_Minh' || tz === 'Asia/Saigon' || countryHeader === 'VN') {
    return 'Việt Nam';
  }
  if (countryHeader && countryHeader !== 'XX') {
    return countryHeader;
  }
  if (tz.includes('/')) {
    const parts = tz.split('/');
    return `${parts[0]} (${parts[1].replace(/_/g, ' ')})`;
  }
  return tz || 'Không xác định';
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 12 * 60 * 60 * 1000,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(payload)
    .digest('base64url');
  if (!safeCompare(sig, expected)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed?.role === 'admin' && typeof parsed?.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token || !verifyAdminToken(token)) {
    res.status(401).json({ error: 'Phiên quản trị không hợp lệ hoặc đã hết hạn.' });
    return;
  }
  next();
}

function isValidGa4Id(id: string): boolean {
  return id === '' || /^G-[A-Z0-9]{4,20}$/i.test(id);
}

function isValidPixelId(id: string): boolean {
  return id === '' || /^\d{8,20}$/.test(id);
}

function upsertCustomerInterest(
  visitorId: string,
  slug: string,
  name: string,
  weight: number,
  timestamp: string
) {
  if (!visitorId || !slug) return;
  const customer = store.customers.find((c) => c.visitorId === visitorId);
  if (!customer) return;
  const existing = customer.interestedProducts.find((item) => item.slug === slug);
  if (existing) {
    existing.score += weight;
    existing.lastAt = timestamp;
  } else {
    customer.interestedProducts.push({
      slug,
      name: name || slug,
      score: weight,
      lastAt: timestamp,
    });
  }
  customer.interestedProducts.sort((a, b) => b.score - a.score);
  customer.updatedAt = timestamp;
}

function getRangeBounds(req: Request): { startMs: number; endMs: number; range: string } {
  const range = cleanStr(req.query.range, 16) || 'week';
  const fromStr = cleanStr(req.query.from, 30);
  const toStr = cleanStr(req.query.to, 30);

  if (fromStr || toStr) {
    const startMs = fromStr ? new Date(`${fromStr}T00:00:00`).getTime() : 0;
    const endMs = toStr
      ? new Date(`${toStr}T23:59:59.999`).getTime()
      : Number.MAX_SAFE_INTEGER;
    return {
      startMs: Number.isFinite(startMs) ? startMs : 0,
      endMs: Number.isFinite(endMs) ? endMs : Number.MAX_SAFE_INTEGER,
      range: 'custom',
    };
  }

  const now = new Date();
  const endMs = now.getTime();
  if (range === 'day') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return { startMs: start, endMs, range };
  }
  if (range === 'week') {
    return { startMs: endMs - 7 * 24 * 60 * 60 * 1000, endMs, range };
  }
  if (range === 'month') {
    return { startMs: endMs - 30 * 24 * 60 * 60 * 1000, endMs, range };
  }
  return { startMs: 0, endMs: Number.MAX_SAFE_INTEGER, range: 'all' };
}

function inRange(iso: string, startMs: number, endMs: number): boolean {
  const ts = new Date(iso).getTime();
  return Number.isFinite(ts) && ts >= startMs && ts <= endMs;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '256kb' }));

  // Public tracking config & active sponsored ads (no PII)
  app.get('/api/public/config', (_req, res) => {
    res.json({
      ga4MeasurementId: store.trackingConfig.ga4MeasurementId,
      metaPixelId: store.trackingConfig.metaPixelId,
      activeAds: store.campaigns.filter((c) => c.active),
    });
  });

  // Visitor session start / resume
  app.post('/api/analytics/session', (req, res) => {
    const visitorId = cleanStr(req.body?.visitorId, 80);
    const sessionId = cleanStr(req.body?.sessionId, 80);
    if (!visitorId || !sessionId) {
      res.status(400).json({ error: 'Thiếu visitorId hoặc sessionId.' });
      return;
    }

    const now = new Date().toISOString();
    const device = detectDevice(req, req.body?.device);
    const region = detectRegion(req, req.body?.timezone);
    const adId = cleanStr(req.body?.adId, 80) || undefined;

    const existingVisitor = store.visitors[visitorId];
    const isReturning = Boolean(existingVisitor);
    if (existingVisitor) {
      existingVisitor.lastSeen = now;
      existingVisitor.device = device;
      existingVisitor.region = region;
    } else {
      store.visitors[visitorId] = {
        id: visitorId,
        firstSeen: now,
        lastSeen: now,
        totalVisits: 0,
        totalDurationSec: 0,
        device,
        region,
      };
    }

    let session = store.sessions.find((s) => s.id === sessionId);
    if (!session) {
      store.visitors[visitorId].totalVisits += 1;
      session = {
        id: sessionId,
        visitorId,
        startedAt: now,
        lastActiveAt: now,
        durationSec: 0,
        isReturning,
        device,
        region,
        adId,
      };
      store.sessions.push(session);
      if (store.sessions.length > 5000) {
        store.sessions = store.sessions.slice(-5000);
      }
    } else if (adId && !session.adId) {
      session.adId = adId;
    }

    persistStore();
    res.json({ ok: true, isReturning, device, region });
  });

  // Real active time heartbeat
  app.post('/api/analytics/heartbeat', (req, res) => {
    const visitorId = cleanStr(req.body?.visitorId, 80);
    const sessionId = cleanStr(req.body?.sessionId, 80);
    const deltaSec = Math.round(cleanNum(req.body?.deltaSec, 0, 120));
    if (!visitorId || !sessionId || deltaSec <= 0) {
      res.json({ ok: true });
      return;
    }

    const now = new Date().toISOString();
    const session = store.sessions.find(
      (s) => s.id === sessionId && s.visitorId === visitorId
    );
    if (session) {
      session.durationSec += deltaSec;
      session.lastActiveAt = now;
    }
    const visitor = store.visitors[visitorId];
    if (visitor) {
      visitor.totalDurationSec += deltaSec;
      visitor.lastSeen = now;
    }

    persistStore();
    res.json({ ok: true });
  });

  // Real behavioral & ad event tracking
  app.post('/api/analytics/event', (req, res) => {
    const type = cleanStr(req.body?.type, 40);
    const visitorId = cleanStr(req.body?.visitorId, 80);
    const sessionId = cleanStr(req.body?.sessionId, 80);
    if (!VALID_EVENT_TYPES.has(type) || !visitorId || !sessionId) {
      res.status(400).json({ error: 'Dữ liệu sự kiện không hợp lệ.' });
      return;
    }

    const timestamp = new Date().toISOString();
    const event: AnalyticsEventRecord = {
      id: `EV-${crypto.randomBytes(6).toString('hex')}`,
      type: type as AnalyticsEventType,
      timestamp,
      visitorId,
      sessionId,
      path: cleanStr(req.body?.path, 200) || undefined,
      productSlug: cleanStr(req.body?.productSlug, 100) || undefined,
      productName: cleanStr(req.body?.productName, 200) || undefined,
      qty: req.body?.qty !== undefined ? cleanNum(req.body.qty, 1, 999) : undefined,
      price: req.body?.price !== undefined ? cleanNum(req.body.price, 0, 1_000_000_000) : undefined,
      orderId: cleanStr(req.body?.orderId, 80) || undefined,
      revenue:
        req.body?.revenue !== undefined
          ? cleanNum(req.body.revenue, 0, 1_000_000_000)
          : undefined,
      adId: cleanStr(req.body?.adId, 80) || undefined,
    };

    store.events.push(event);
    if (store.events.length > 20000) {
      store.events = store.events.slice(-20000);
    }

    if (event.productSlug && event.productName) {
      const weight =
        type === 'add_to_cart'
          ? 3
          : type === 'product_click'
            ? 2
            : type === 'product_view'
              ? 1
              : 0;
      if (weight > 0) {
        upsertCustomerInterest(
          visitorId,
          event.productSlug,
          event.productName,
          weight,
          timestamp
        );
      }
    }

    persistStore();
    res.json({ ok: true, id: event.id });
  });

  // Customer CRM record sync (from real orders, signups, or contact inquiries)
  app.post('/api/analytics/customer', (req, res) => {
    const email = cleanStr(req.body?.email, 160).toLowerCase();
    const phone = cleanStr(req.body?.phone, 40);
    const name = cleanStr(req.body?.name, 160);
    const address = cleanStr(req.body?.address, 300);
    const visitorId = cleanStr(req.body?.visitorId, 80) || undefined;

    if (!email && !phone && !name) {
      res.status(400).json({ error: 'Thiếu thông tin khách hàng.' });
      return;
    }

    const now = new Date().toISOString();
    let customer = store.customers.find(
      (c) =>
        (email && c.email === email) ||
        (phone && c.phone === phone) ||
        (visitorId && c.visitorId === visitorId)
    );

    if (!customer) {
      customer = {
        id: `CUS-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
        visitorId,
        name: name || 'Khách hàng',
        email,
        phone,
        address,
        createdAt: now,
        updatedAt: now,
        interestedProducts: [],
        orders: [],
        totalSpent: 0,
      };
      store.customers.push(customer);
    } else {
      if (name) customer.name = name;
      if (email) customer.email = email;
      if (phone) customer.phone = phone;
      if (address) customer.address = address;
      if (visitorId) customer.visitorId = visitorId;
      customer.updatedAt = now;
    }

    // Backfill interested products from visitor's tracked events
    if (visitorId) {
      for (const ev of store.events) {
        if (
          ev.visitorId === visitorId &&
          ev.productSlug &&
          ev.productName &&
          (ev.type === 'product_view' ||
            ev.type === 'product_click' ||
            ev.type === 'add_to_cart')
        ) {
          const weight = ev.type === 'add_to_cart' ? 3 : ev.type === 'product_click' ? 2 : 1;
          const existingInterest = customer.interestedProducts.find(
            (p) => p.slug === ev.productSlug
          );
          if (!existingInterest) {
            customer.interestedProducts.push({
              slug: ev.productSlug,
              name: ev.productName,
              score: weight,
              lastAt: ev.timestamp,
            });
          }
        }
      }
      customer.interestedProducts.sort((a, b) => b.score - a.score);
    }

    const orderPayload = req.body?.order;
    if (orderPayload && typeof orderPayload === 'object') {
      const orderId = cleanStr(orderPayload.orderId, 80);
      const orderTotal = cleanNum(orderPayload.total, 0, 1_000_000_000);
      const pay = cleanStr(orderPayload.pay, 40) || 'cod';
      const adId = cleanStr(orderPayload.adId, 80) || undefined;
      const rawItems = Array.isArray(orderPayload.items) ? orderPayload.items : [];
      const items = rawItems.slice(0, 50).map((item: Record<string, unknown>) => ({
        slug: cleanStr(item?.slug, 100),
        name: cleanStr(item?.name, 200),
        qty: cleanNum(item?.qty, 1, 999),
        price: cleanNum(item?.price, 0, 1_000_000_000),
      }));

      if (orderId && !customer.orders.some((o) => o.orderId === orderId)) {
        customer.orders.unshift({
          orderId,
          date: now,
          total: orderTotal,
          pay,
          adId,
          items,
        });
        customer.totalSpent = customer.orders.reduce((sum, o) => sum + o.total, 0);

        for (const item of items) {
          if (item.slug) {
            upsertCustomerInterest(visitorId ?? '', item.slug, item.name, 5, now);
          }
        }
      }
    }

    persistStore();
    res.json({ ok: true, customerId: customer.id });
  });

  // Privacy deletion (Right to erasure for a visitor ID)
  app.delete('/api/analytics/visitor/:visitorId', (req, res) => {
    const visitorId = cleanStr(req.params.visitorId, 80);
    if (!visitorId) {
      res.status(400).json({ error: 'Thiếu visitorId.' });
      return;
    }
    delete store.visitors[visitorId];
    store.sessions = store.sessions.filter((s) => s.visitorId !== visitorId);
    store.events = store.events.filter((e) => e.visitorId !== visitorId);
    for (const c of store.customers) {
      if (c.visitorId === visitorId) {
        c.visitorId = undefined;
      }
    }
    persistStore();
    res.json({ ok: true });
  });

  // Admin auth status
  app.get('/api/admin/auth-status', (_req, res) => {
    const envConfigured = Boolean((process.env.ADMIN_PASSCODE ?? '').trim());
    const claimed = Boolean(store.adminAuth.passwordHash && store.adminAuth.salt);
    res.json({ configured: envConfigured, claimed });
  });

  // First-run admin password setup (locked once claimed or env configured)
  app.post('/api/admin/claim', (req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE ?? '').trim();
    if (envPass) {
      res.status(403).json({ error: 'Mật khẩu quản trị đã được cấu hình qua biến môi trường.' });
      return;
    }
    if (store.adminAuth.passwordHash && store.adminAuth.salt) {
      res.status(403).json({ error: 'Mật khẩu quản trị đã được thiết lập trước đó.' });
      return;
    }
    const password = cleanStr(req.body?.password, 128);
    if (password.length < 6) {
      res.status(400).json({ error: 'Mật khẩu quản trị cần ít nhất 6 ký tự.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    store.adminAuth = { passwordHash, salt };
    persistStore();
    res.json({ token: signAdminToken() });
  });

  // Admin login
  app.post('/api/admin/login', (req, res) => {
    const password = cleanStr(req.body?.password, 128);
    const envPass = (process.env.ADMIN_PASSCODE ?? '').trim();

    if (envPass) {
      if (!safeCompare(password, envPass)) {
        res.status(401).json({ error: 'Mật khẩu quản trị không đúng.' });
        return;
      }
      res.json({ token: signAdminToken() });
      return;
    }

    if (!store.adminAuth.passwordHash || !store.adminAuth.salt) {
      res.status(400).json({ error: 'Chưa thiết lập mật khẩu quản trị.' });
      return;
    }
    const attemptHash = hashPassword(password, store.adminAuth.salt);
    if (!safeCompare(attemptHash, store.adminAuth.passwordHash)) {
      res.status(401).json({ error: 'Mật khẩu quản trị không đúng.' });
      return;
    }
    res.json({ token: signAdminToken() });
  });

  // Protected Admin Dashboard aggregate endpoint
  app.get('/api/admin/dashboard', requireAdmin, (req, res) => {
    const { startMs, endMs, range } = getRangeBounds(req);

    const sessions = store.sessions.filter((s) => inRange(s.startedAt, startMs, endMs));
    const events = store.events.filter((e) => inRange(e.timestamp, startMs, endMs));

    const uniqueVisitors = new Set<string>();
    const newVisitorSet = new Set<string>();
    const returningVisitorSet = new Set<string>();
    const deviceCounts: Record<DeviceType, number> = {
      Desktop: 0,
      Mobile: 0,
      Tablet: 0,
    };
    const regionCounts: Record<string, number> = {};
    let totalDurationSec = 0;

    for (const s of sessions) {
      uniqueVisitors.add(s.visitorId);
      if (s.isReturning) {
        returningVisitorSet.add(s.visitorId);
      } else {
        newVisitorSet.add(s.visitorId);
      }
      deviceCounts[s.device] = (deviceCounts[s.device] ?? 0) + 1;
      regionCounts[s.region] = (regionCounts[s.region] ?? 0) + 1;
      totalDurationSec += s.durationSec;
    }

    const totalVisits = sessions.length;
    const avgTimeOnSiteSec =
      totalVisits > 0 ? Math.round(totalDurationSec / totalVisits) : 0;

    const productStatsMap = new Map<
      string,
      {
        slug: string;
        name: string;
        views: number;
        clicks: number;
        addToCarts: number;
        purchases: number;
        revenue: number;
      }
    >();

    function ensureProduct(slug: string, name?: string) {
      let row = productStatsMap.get(slug);
      if (!row) {
        row = {
          slug,
          name: name || slug,
          views: 0,
          clicks: 0,
          addToCarts: 0,
          purchases: 0,
          revenue: 0,
        };
        productStatsMap.set(slug, row);
      } else if (name && row.name === row.slug) {
        row.name = name;
      }
      return row;
    }

    let totalProductViews = 0;
    let totalProductClicks = 0;
    let totalAddToCarts = 0;
    let totalPurchases = 0;
    let totalRevenue = 0;

    for (const ev of events) {
      if (ev.type === 'product_view') {
        totalProductViews += 1;
        if (ev.productSlug) {
          ensureProduct(ev.productSlug, ev.productName).views += 1;
        }
      } else if (ev.type === 'product_click') {
        totalProductClicks += 1;
        if (ev.productSlug) {
          ensureProduct(ev.productSlug, ev.productName).clicks += 1;
        }
      } else if (ev.type === 'add_to_cart') {
        totalAddToCarts += 1;
        if (ev.productSlug) {
          ensureProduct(ev.productSlug, ev.productName).addToCarts += ev.qty ?? 1;
        }
      } else if (ev.type === 'purchase') {
        totalPurchases += 1;
        totalRevenue += ev.revenue ?? 0;
        if (ev.productSlug) {
          const p = ensureProduct(ev.productSlug, ev.productName);
          p.purchases += ev.qty ?? 1;
          p.revenue += ev.revenue ?? 0;
        }
      }
    }

    // Also include item-level order stats from customer orders in range
    const purchaseOrdersInRange = new Set<string>();
    for (const cust of store.customers) {
      for (const ord of cust.orders) {
        if (inRange(ord.date, startMs, endMs)) {
          purchaseOrdersInRange.add(ord.orderId);
          for (const item of ord.items) {
            if (item.slug) {
              const p = ensureProduct(item.slug, item.name);
              // Only add item breakdown if purchase event wasn't individually tagged per slug
              const alreadyCounted = events.some(
                (ev) =>
                  ev.type === 'purchase' &&
                  ev.orderId === ord.orderId &&
                  ev.productSlug === item.slug
              );
              if (!alreadyCounted) {
                p.purchases += item.qty;
                p.revenue += item.price * item.qty;
              }
            }
          }
        }
      }
    }

    const productStats = Array.from(productStatsMap.values()).sort(
      (a, b) =>
        b.views + b.clicks * 2 + b.addToCarts * 3 + b.purchases * 4 -
        (a.views + a.clicks * 2 + a.addToCarts * 3 + a.purchases * 4)
    );
    const topProduct = productStats[0] ?? null;

    // Time-series grouping by day (YYYY-MM-DD)
    const bucketMap = new Map<
      string,
      { date: string; visits: number; addToCarts: number; orders: number; revenue: number }
    >();
    function ensureBucket(iso: string) {
      const day = iso.slice(0, 10);
      let b = bucketMap.get(day);
      if (!b) {
        b = { date: day, visits: 0, addToCarts: 0, orders: 0, revenue: 0 };
        bucketMap.set(day, b);
      }
      return b;
    }

    for (const s of sessions) {
      ensureBucket(s.startedAt).visits += 1;
    }
    for (const ev of events) {
      if (ev.type === 'add_to_cart') {
        ensureBucket(ev.timestamp).addToCarts += 1;
      } else if (ev.type === 'purchase') {
        const b = ensureBucket(ev.timestamp);
        b.orders += 1;
        b.revenue += ev.revenue ?? 0;
      }
    }
    const timeSeries = Array.from(bucketMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    // Real Ad campaign metrics
    const campaignStats = store.campaigns.map((camp) => {
      const impressions = events.filter(
        (ev) => ev.type === 'ad_impression' && ev.adId === camp.id
      ).length;
      const clicks = events.filter(
        (ev) => ev.type === 'ad_click' && ev.adId === camp.id
      ).length;
      const adOrders = events.filter(
        (ev) => ev.type === 'purchase' && ev.adId === camp.id
      );
      const ordersCount = adOrders.length;
      const revenue = adOrders.reduce((sum, ev) => sum + (ev.revenue ?? 0), 0);
      const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;
      const conversionRate =
        clicks > 0 ? Number(((ordersCount / clicks) * 100).toFixed(2)) : 0;

      return {
        ...camp,
        impressions,
        clicks,
        ctr,
        orders: ordersCount,
        conversionRate,
        revenue,
      };
    });

    const customers = [...store.customers].sort((a, b) => b.totalSpent - a.totalSpent);

    res.json({
      range,
      summary: {
        totalVisits,
        uniqueVisitors: uniqueVisitors.size,
        newVisitors: newVisitorSet.size,
        returningVisitors: returningVisitorSet.size,
        avgTimeOnSiteSec,
        totalProductViews,
        totalProductClicks,
        totalAddToCarts,
        totalPurchases,
        totalRevenue,
        conversionRate:
          totalVisits > 0
            ? Number(((totalPurchases / totalVisits) * 100).toFixed(2))
            : 0,
        topProduct,
      },
      devices: (Object.entries(deviceCounts) as [DeviceType, number][]).map(
        ([device, count]) => ({ device, count })
      ),
      regions: Object.entries(regionCounts)
        .map(([region, count]) => ({ region, count }))
        .sort((a, b) => b.count - a.count),
      timeSeries,
      productStats,
      campaigns: campaignStats,
      customers,
      trackingConfig: store.trackingConfig,
      recentEvents: events.slice(-20).reverse(),
    });
  });

  // Create ad campaign
  app.post('/api/admin/ads', requireAdmin, (req, res) => {
    const name = cleanStr(req.body?.name, 160);
    const channel = cleanStr(req.body?.channel, 40);
    const targetSlug = cleanStr(req.body?.targetSlug, 100);
    const headline = cleanStr(req.body?.headline, 200);
    const description = cleanStr(req.body?.description, 400);
    const budget = cleanNum(req.body?.budget, 0, 10_000_000_000);

    if (name.length < 2 || !VALID_CHANNELS.has(channel) || !targetSlug) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ thông tin chiến dịch quảng cáo.' });
      return;
    }

    const campaign: AdCampaignRecord = {
      id: `AD-${Date.now().toString().slice(-6)}`,
      name,
      channel: channel as AdChannel,
      targetSlug,
      headline: headline || name,
      description:
        description || 'Khám phá sản phẩm CeraVe chính hãng với 3 ceramide thiết yếu.',
      budget,
      active: true,
      createdAt: new Date().toISOString(),
    };

    store.campaigns.unshift(campaign);
    persistStore();
    res.status(201).json({ campaign });
  });

  // Toggle / update ad campaign
  app.patch('/api/admin/ads/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const campaign = store.campaigns.find((c) => c.id === id);
    if (!campaign) {
      res.status(404).json({ error: 'Không tìm thấy chiến dịch.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') {
      campaign.active = req.body.active;
    }
    if (req.body?.budget !== undefined) {
      campaign.budget = cleanNum(req.body.budget, 0, 10_000_000_000);
    }
    persistStore();
    res.json({ campaign });
  });

  // Delete ad campaign
  app.delete('/api/admin/ads/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const before = store.campaigns.length;
    store.campaigns = store.campaigns.filter((c) => c.id !== id);
    if (store.campaigns.length === before) {
      res.status(404).json({ error: 'Không tìm thấy chiến dịch.' });
      return;
    }
    persistStore();
    res.json({ ok: true });
  });

  // Update GA4 & Meta Pixel configuration
  app.put('/api/admin/tracking-config', requireAdmin, (req, res) => {
    const ga4MeasurementId = cleanStr(req.body?.ga4MeasurementId, 40).toUpperCase();
    const metaPixelId = cleanStr(req.body?.metaPixelId, 40);

    if (!isValidGa4Id(ga4MeasurementId)) {
      res.status(400).json({ error: 'Mã Google Analytics 4 không hợp lệ (VD: G-XXXXXXXXXX).' });
      return;
    }
    if (!isValidPixelId(metaPixelId)) {
      res.status(400).json({ error: 'Mã Meta Pixel ID phải gồm 8–20 chữ số.' });
      return;
    }

    store.trackingConfig = { ga4MeasurementId, metaPixelId };
    persistStore();
    res.json({ trackingConfig: store.trackingConfig });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
