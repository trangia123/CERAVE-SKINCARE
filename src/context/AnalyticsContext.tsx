import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Product } from '../data/products';

export interface ConsentState {
  decided: boolean;
  analytics: boolean;
  marketing: boolean;
  updatedAt?: string;
}

export interface ActiveAdCampaign {
  id: string;
  name: string;
  channel: string;
  targetSlug: string;
  headline: string;
  description: string;
  budget: number;
  active: boolean;
  createdAt: string;
}

export interface IntegrationDispatch {
  id: string;
  platform: 'GA4' | 'Meta Pixel';
  eventName: string;
  detail: string;
  timestamp: string;
}

interface AnalyticsContextValue {
  consent: ConsentState;
  privacyModalOpen: boolean;
  setPrivacyModalOpen: (open: boolean) => void;
  updateConsent: (patch: { analytics: boolean; marketing: boolean }) => void;
  eraseMyTrackingData: () => Promise<void>;
  activeAds: ActiveAdCampaign[];
  ga4MeasurementId: string;
  metaPixelId: string;
  dispatchedIntegrations: IntegrationDispatch[];
  refreshPublicConfig: () => Promise<void>;
  trackPageView: (path: string) => void;
  trackProductView: (product: Product) => void;
  trackProductClick: (product: Product) => void;
  trackAddToCart: (product: Product, qty?: number) => void;
  trackCheckoutStart: (items: { product: Product; qty: number }[], total: number) => void;
  trackPurchase: (payload: {
    orderId: string;
    total: number;
    items: { product: Product; qty: number }[];
  }) => void;
  trackAdImpression: (adId: string) => void;
  trackAdClick: (adId: string) => void;
  syncCustomer: (payload: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    order?: {
      orderId: string;
      total: number;
      pay: string;
      items: { slug: string; name: string; qty: number; price: number }[];
    };
  }) => Promise<void>;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[];
      loaded?: boolean;
      version?: string;
      push?: (...args: unknown[]) => void;
    };
    _fbq?: unknown;
  }
}

const CONSENT_KEY = 'ceracare-consent';
const VISITOR_KEY = 'ceracare-vid';
const SESSION_KEY = 'ceracare-sid';
const AD_ATTR_KEY = 'ceracare-ad-attr';

const DEFAULT_CONSENT: ConsentState = {
  decided: false,
  analytics: false,
  marketing: false,
};

const AnalyticsContext = createContext<AnalyticsContextValue | null>(null);

function readStoredConsent(): ConsentState {
  try {
    const raw = JSON.parse(localStorage.getItem(CONSENT_KEY) ?? 'null');
    if (raw && typeof raw.decided === 'boolean') {
      return {
        decided: Boolean(raw.decided),
        analytics: Boolean(raw.analytics),
        marketing: Boolean(raw.marketing),
        updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
      };
    }
  } catch {
    // ignore invalid JSON
  }
  return DEFAULT_CONSENT;
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getClientDevice(): 'Desktop' | 'Mobile' | 'Tablet' {
  if (typeof window === 'undefined') return 'Desktop';
  const w = window.innerWidth;
  const ua = navigator.userAgent.toLowerCase();
  if (/ipad|tablet/.test(ua) || (w >= 768 && w <= 1024 && 'ontouchstart' in window)) {
    return 'Tablet';
  }
  if (/mobile|iphone|ipod|android/.test(ua) || w < 768) {
    return 'Mobile';
  }
  return 'Desktop';
}

function getClientTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

function isValidGa4(id: string): boolean {
  return /^G-[A-Z0-9]{4,20}$/i.test(id);
}

function isValidPixel(id: string): boolean {
  return /^\d{8,20}$/.test(id);
}

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<ConsentState>(readStoredConsent);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [activeAds, setActiveAds] = useState<ActiveAdCampaign[]>([]);
  const [ga4MeasurementId, setGa4MeasurementId] = useState<string>(
    () => (import.meta.env.VITE_GA4_MEASUREMENT_ID ?? '').trim()
  );
  const [metaPixelId, setMetaPixelId] = useState<string>(
    () => (import.meta.env.VITE_META_PIXEL_ID ?? '').trim()
  );
  const [dispatchedIntegrations, setDispatchedIntegrations] = useState<
    IntegrationDispatch[]
  >([]);

  const visitorIdRef = useRef<string>('');
  const sessionIdRef = useRef<string>('');
  const pendingAdIdRef = useRef<string>('');
  const sessionInitializedRef = useRef<boolean>(false);
  const loadedGa4Ref = useRef<string>('');
  const loadedPixelRef = useRef<string>('');
  const impressionSeenRef = useRef<Set<string>>(new Set());
  const visibleStartMsRef = useRef<number | null>(null);

  const appendDispatch = useCallback(
    (platform: 'GA4' | 'Meta Pixel', eventName: string, detail: string) => {
      setDispatchedIntegrations((prev) =>
        [
          {
            id: createId('DSP'),
            platform,
            eventName,
            detail,
            timestamp: new Date().toISOString(),
          },
          ...prev,
        ].slice(0, 30)
      );
    },
    []
  );

  // Capture ?ad_id=... from URL safely
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const adId = params.get('ad_id')?.trim();
    if (adId) {
      pendingAdIdRef.current = adId;
      if (consent.marketing) {
        sessionStorage.setItem(AD_ATTR_KEY, adId);
      }
    }
  }, [consent.marketing]);

  const getActiveAdId = useCallback((): string | undefined => {
    if (!consent.marketing) return undefined;
    return sessionStorage.getItem(AD_ATTR_KEY) || pendingAdIdRef.current || undefined;
  }, [consent.marketing]);

  const ensureIds = useCallback((): { visitorId: string; sessionId: string } | null => {
    if (!consent.analytics && !consent.marketing) return null;
    let vid = visitorIdRef.current || localStorage.getItem(VISITOR_KEY) || '';
    if (!vid) {
      vid = createId('VIS');
      localStorage.setItem(VISITOR_KEY, vid);
    }
    visitorIdRef.current = vid;

    let sid = sessionIdRef.current || sessionStorage.getItem(SESSION_KEY) || '';
    if (!sid) {
      sid = createId('SES');
      sessionStorage.setItem(SESSION_KEY, sid);
    }
    sessionIdRef.current = sid;
    return { visitorId: vid, sessionId: sid };
  }, [consent.analytics, consent.marketing]);

  const refreshPublicConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/public/config');
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.ga4MeasurementId === 'string') {
        setGa4MeasurementId(data.ga4MeasurementId);
      }
      if (typeof data.metaPixelId === 'string') {
        setMetaPixelId(data.metaPixelId);
      }
      if (Array.isArray(data.activeAds)) {
        setActiveAds(data.activeAds);
      }
    } catch {
      // ignore offline/transient errors
    }
  }, []);

  useEffect(() => {
    void refreshPublicConfig();
  }, [refreshPublicConfig]);

  // Inject GA4 safely when consented & configured
  useEffect(() => {
    if (!consent.analytics || !isValidGa4(ga4MeasurementId)) return;
    if (loadedGa4Ref.current === ga4MeasurementId) return;

    window.dataLayer = window.dataLayer || [];
    if (!window.gtag) {
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args);
      };
    }

    const scriptId = `ga4-script-${ga4MeasurementId}`;
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4MeasurementId)}`;
      document.head.appendChild(script);
    }

    window.gtag('js', new Date());
    window.gtag('config', ga4MeasurementId, { anonymize_ip: true });
    loadedGa4Ref.current = ga4MeasurementId;
    appendDispatch('GA4', 'config', ga4MeasurementId);
  }, [consent.analytics, ga4MeasurementId, appendDispatch]);

  // Inject Meta Pixel safely when consented & configured
  useEffect(() => {
    if (!consent.marketing || !isValidPixel(metaPixelId)) return;
    if (loadedPixelRef.current === metaPixelId) return;

    if (!window.fbq) {
      const n = function fbqStub(...args: unknown[]) {
        if (n.callMethod) {
          n.callMethod(...args);
        } else {
          n.queue = n.queue || [];
          n.queue.push(args);
        }
      } as NonNullable<Window['fbq']>;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      window.fbq = n;
      window._fbq = n;

      const script = document.createElement('script');
      script.id = 'meta-pixel-script';
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }

    window.fbq('init', metaPixelId);
    window.fbq('track', 'PageView');
    loadedPixelRef.current = metaPixelId;
    appendDispatch('Meta Pixel', 'init', metaPixelId);
  }, [consent.marketing, metaPixelId, appendDispatch]);

  // Register visitor & session once analytics consent is granted
  useEffect(() => {
    if (!consent.analytics) {
      sessionInitializedRef.current = false;
      return;
    }
    const ids = ensureIds();
    if (!ids) return;

    if (pendingAdIdRef.current && consent.marketing) {
      sessionStorage.setItem(AD_ATTR_KEY, pendingAdIdRef.current);
    }

    if (sessionInitializedRef.current) return;
    sessionInitializedRef.current = true;

    fetch('/api/analytics/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorId: ids.visitorId,
        sessionId: ids.sessionId,
        device: getClientDevice(),
        timezone: getClientTimezone(),
        adId: getActiveAdId(),
      }),
    }).catch(() => {});
  }, [consent.analytics, consent.marketing, ensureIds, getActiveAdId]);

  // Real active time-on-site heartbeat
  useEffect(() => {
    if (!consent.analytics) {
      visibleStartMsRef.current = null;
      return;
    }

    const flushDuration = (useBeacon = false) => {
      const ids = ensureIds();
      if (!ids || visibleStartMsRef.current === null) return;
      const now = Date.now();
      const deltaSec = Math.round((now - visibleStartMsRef.current) / 1000);
      visibleStartMsRef.current = document.visibilityState === 'visible' ? now : null;
      if (deltaSec <= 0) return;

      const payload = JSON.stringify({
        visitorId: ids.visitorId,
        sessionId: ids.sessionId,
        deltaSec: Math.min(deltaSec, 120),
      });

      if (useBeacon && typeof navigator.sendBeacon === 'function') {
        navigator.sendBeacon(
          '/api/analytics/heartbeat',
          new Blob([payload], { type: 'application/json' })
        );
      } else {
        fetch('/api/analytics/heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        }).catch(() => {});
      }
    };

    if (document.visibilityState === 'visible') {
      visibleStartMsRef.current = Date.now();
    }

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        flushDuration(false);
      }
    }, 10_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushDuration(true);
      } else {
        visibleStartMsRef.current = Date.now();
      }
    };

    const handlePageHide = () => flushDuration(true);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      flushDuration(true);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [consent.analytics, ensureIds]);

  const sendEvent = useCallback(
    (payload: Record<string, unknown>, isMarketingEvent = false) => {
      if (isMarketingEvent ? !consent.marketing : !consent.analytics) return;
      const ids = ensureIds();
      if (!ids) return;
      fetch('/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          visitorId: ids.visitorId,
          sessionId: ids.sessionId,
          adId: payload.adId ?? getActiveAdId(),
        }),
      }).catch(() => {});
    },
    [consent.analytics, consent.marketing, ensureIds, getActiveAdId]
  );

  const fireGa4 = useCallback(
    (eventName: string, params: Record<string, unknown>, detail: string) => {
      if (!consent.analytics || !isValidGa4(ga4MeasurementId)) return;
      if (window.gtag) {
        window.gtag('event', eventName, params);
        appendDispatch('GA4', eventName, detail);
      }
    },
    [consent.analytics, ga4MeasurementId, appendDispatch]
  );

  const firePixel = useCallback(
    (eventName: string, params: Record<string, unknown>, detail: string) => {
      if (!consent.marketing || !isValidPixel(metaPixelId)) return;
      if (window.fbq) {
        window.fbq('track', eventName, params);
        appendDispatch('Meta Pixel', eventName, detail);
      }
    },
    [consent.marketing, metaPixelId, appendDispatch]
  );

  const trackPageView = useCallback(
    (path: string) => {
      sendEvent({ type: 'page_view', path });
      fireGa4('page_view', { page_path: path }, path);
      firePixel('PageView', { path }, path);
    },
    [sendEvent, fireGa4, firePixel]
  );

  const trackProductView = useCallback(
    (product: Product) => {
      sendEvent({
        type: 'product_view',
        productSlug: product.slug,
        productName: product.name,
        price: product.price,
      });
      fireGa4(
        'view_item',
        {
          currency: 'VND',
          value: product.price,
          items: [{ item_id: product.slug, item_name: product.name, price: product.price }],
        },
        product.name
      );
      firePixel(
        'ViewContent',
        {
          content_ids: [product.slug],
          content_name: product.name,
          content_type: 'product',
          value: product.price,
          currency: 'VND',
        },
        product.name
      );
    },
    [sendEvent, fireGa4, firePixel]
  );

  const trackProductClick = useCallback(
    (product: Product) => {
      sendEvent({
        type: 'product_click',
        productSlug: product.slug,
        productName: product.name,
        price: product.price,
      });
      fireGa4(
        'select_item',
        {
          items: [{ item_id: product.slug, item_name: product.name, price: product.price }],
        },
        product.name
      );
    },
    [sendEvent, fireGa4]
  );

  const trackAddToCart = useCallback(
    (product: Product, qty = 1) => {
      sendEvent({
        type: 'add_to_cart',
        productSlug: product.slug,
        productName: product.name,
        qty,
        price: product.price,
      });
      fireGa4(
        'add_to_cart',
        {
          currency: 'VND',
          value: product.price * qty,
          items: [
            {
              item_id: product.slug,
              item_name: product.name,
              price: product.price,
              quantity: qty,
            },
          ],
        },
        `${qty} × ${product.name}`
      );
      firePixel(
        'AddToCart',
        {
          content_ids: [product.slug],
          content_name: product.name,
          content_type: 'product',
          value: product.price * qty,
          currency: 'VND',
        },
        `${qty} × ${product.name}`
      );
    },
    [sendEvent, fireGa4, firePixel]
  );

  const trackCheckoutStart = useCallback(
    (items: { product: Product; qty: number }[], total: number) => {
      if (items.length === 0) return;
      sendEvent({
        type: 'checkout_start',
        revenue: total,
      });
      fireGa4(
        'begin_checkout',
        {
          currency: 'VND',
          value: total,
          items: items.map((i) => ({
            item_id: i.product.slug,
            item_name: i.product.name,
            price: i.product.price,
            quantity: i.qty,
          })),
        },
        `${items.length} sản phẩm`
      );
      firePixel(
        'InitiateCheckout',
        {
          content_ids: items.map((i) => i.product.slug),
          num_items: items.reduce((sum, i) => sum + i.qty, 0),
          value: total,
          currency: 'VND',
        },
        `${items.length} sản phẩm`
      );
    },
    [sendEvent, fireGa4, firePixel]
  );

  const trackPurchase = useCallback(
    ({
      orderId,
      total,
      items,
    }: {
      orderId: string;
      total: number;
      items: { product: Product; qty: number }[];
    }) => {
      sendEvent({
        type: 'purchase',
        orderId,
        revenue: total,
      });
      fireGa4(
        'purchase',
        {
          transaction_id: orderId,
          currency: 'VND',
          value: total,
          items: items.map((i) => ({
            item_id: i.product.slug,
            item_name: i.product.name,
            price: i.product.price,
            quantity: i.qty,
          })),
        },
        `Đơn ${orderId}`
      );
      firePixel(
        'Purchase',
        {
          content_ids: items.map((i) => i.product.slug),
          content_type: 'product',
          value: total,
          currency: 'VND',
        },
        `Đơn ${orderId}`
      );
    },
    [sendEvent, fireGa4, firePixel]
  );

  const trackAdImpression = useCallback(
    (adId: string) => {
      if (!adId || impressionSeenRef.current.has(adId)) return;
      if (!consent.analytics && !consent.marketing) return;
      impressionSeenRef.current.add(adId);
      const ids = ensureIds();
      if (!ids) return;
      fetch('/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'ad_impression',
          adId,
          visitorId: ids.visitorId,
          sessionId: ids.sessionId,
        }),
      }).catch(() => {});
    },
    [consent.analytics, consent.marketing, ensureIds]
  );

  const trackAdClick = useCallback(
    (adId: string) => {
      if (!adId) return;
      pendingAdIdRef.current = adId;
      if (consent.marketing) {
        sessionStorage.setItem(AD_ATTR_KEY, adId);
      }
      if (!consent.analytics && !consent.marketing) return;
      const ids = ensureIds();
      if (!ids) return;
      fetch('/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'ad_click',
          adId,
          visitorId: ids.visitorId,
          sessionId: ids.sessionId,
        }),
      }).catch(() => {});
    },
    [consent.analytics, consent.marketing, ensureIds]
  );

  const syncCustomer = useCallback(
    async (payload: {
      name?: string;
      email?: string;
      phone?: string;
      address?: string;
      order?: {
        orderId: string;
        total: number;
        pay: string;
        items: { slug: string; name: string; qty: number; price: number }[];
      };
    }) => {
      try {
        const ids = consent.analytics ? ensureIds() : null;
        const adId = getActiveAdId();
        await fetch('/api/analytics/customer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            visitorId: ids?.visitorId,
            order: payload.order ? { ...payload.order, adId } : undefined,
          }),
        });
      } catch {
        // ignore network errors
      }
    },
    [consent.analytics, ensureIds, getActiveAdId]
  );

  const updateConsent = useCallback(
    (patch: { analytics: boolean; marketing: boolean }) => {
      const next: ConsentState = {
        decided: true,
        analytics: patch.analytics,
        marketing: patch.marketing,
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(CONSENT_KEY, JSON.stringify(next));
      setConsent(next);
      setPrivacyModalOpen(false);
    },
    []
  );

  const eraseMyTrackingData = useCallback(async () => {
    const vid = visitorIdRef.current || localStorage.getItem(VISITOR_KEY) || '';
    if (vid) {
      await fetch(`/api/analytics/visitor/${encodeURIComponent(vid)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
    localStorage.removeItem(VISITOR_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(AD_ATTR_KEY);
    visitorIdRef.current = '';
    sessionIdRef.current = '';
    sessionInitializedRef.current = false;
    const resetConsent: ConsentState = {
      decided: true,
      analytics: false,
      marketing: false,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(CONSENT_KEY, JSON.stringify(resetConsent));
    setConsent(resetConsent);
    setDispatchedIntegrations([]);
    setPrivacyModalOpen(false);
  }, []);

  const value = useMemo<AnalyticsContextValue>(
    () => ({
      consent,
      privacyModalOpen,
      setPrivacyModalOpen,
      updateConsent,
      eraseMyTrackingData,
      activeAds,
      ga4MeasurementId,
      metaPixelId,
      dispatchedIntegrations,
      refreshPublicConfig,
      trackPageView,
      trackProductView,
      trackProductClick,
      trackAddToCart,
      trackCheckoutStart,
      trackPurchase,
      trackAdImpression,
      trackAdClick,
      syncCustomer,
    }),
    [
      consent,
      privacyModalOpen,
      updateConsent,
      eraseMyTrackingData,
      activeAds,
      ga4MeasurementId,
      metaPixelId,
      dispatchedIntegrations,
      refreshPublicConfig,
      trackPageView,
      trackProductView,
      trackProductClick,
      trackAddToCart,
      trackCheckoutStart,
      trackPurchase,
      trackAdImpression,
      trackAdClick,
      syncCustomer,
    ]
  );

  return (
    <AnalyticsContext.Provider value={value}>{children}</AnalyticsContext.Provider>
  );
}

export function useAnalytics(): AnalyticsContextValue {
  const ctx = useContext(AnalyticsContext);
  if (!ctx) {
    throw new Error('useAnalytics must be used inside AnalyticsProvider');
  }
  return ctx;
}
