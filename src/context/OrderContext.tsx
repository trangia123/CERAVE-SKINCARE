import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { type CartLine } from './CartContext';

export type OrderStatus = 'pending' | 'preparing' | 'shipping' | 'delivered';

export type PaymentMethod =
  | 'payoo-qr'
  | 'apple-samsung-pay'
  | 'atm'
  | 'visa-master-jcb'
  | 'installment'
  | 'momo-paylater'
  | 'momo'
  | 'cod'
  | 'bank'
  | 'wallet';

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  'payoo-qr': 'Payoo QR Code',
  'apple-samsung-pay': 'Thanh toán bằng Apple Pay / Samsung Pay',
  atm: 'Thanh toán bằng thẻ ATM',
  'visa-master-jcb': 'Thanh toán online bằng thẻ Visa/Master/JCB',
  installment: 'Thanh toán trả góp',
  'momo-paylater': 'Ví Trả Sau - MoMo',
  momo: 'Ví MoMo',
  cod: 'Thanh toán khi nhận hàng (COD)',
  bank: 'Chuyển khoản ngân hàng',
  wallet: 'Ví điện tử',
};

export interface OrderRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  lines: CartLine[];
  subtotal: number;
  discount?: number;
  promoCode?: string;
  ship: number;
  pay: PaymentMethod;
  name: string;
  phone: string;
  email: string;
  address: string;
  note: string;
}

export interface ProductReview {
  id: string;
  orderId: string;
  productSlug: string;
  author: string;
  skinType: string;
  stars: number;
  comment: string;
  createdAt: string;
}

export const ORDER_STEPS: {
  key: OrderStatus;
  label: string;
  description: string;
}[] = [
  {
    key: 'pending',
    label: 'Đã đặt hàng',
    description: 'Đơn hàng đã được tiếp nhận và đang chờ xác nhận.',
  },
  {
    key: 'preparing',
    label: 'Đang chuẩn bị',
    description: 'Cửa hàng đang kiểm tra và đóng gói sản phẩm.',
  },
  {
    key: 'shipping',
    label: 'Đang giao hàng',
    description: 'Đơn hàng đang trên đường giao đến địa chỉ của bạn.',
  },
  {
    key: 'delivered',
    label: 'Đã giao hàng',
    description: 'Giao hàng thành công. Bạn có thể đánh giá sản phẩm.',
  },
];

export const NEXT_ORDER_STATUS: Record<OrderStatus, OrderStatus | null> = {
  pending: 'preparing',
  preparing: 'shipping',
  shipping: 'delivered',
  delivered: null,
};

interface OrderContextValue {
  orders: OrderRecord[];
  reviews: ProductReview[];
  addOrder: (order: Omit<OrderRecord, 'createdAt' | 'updatedAt' | 'status'>) => OrderRecord;
  advanceOrderStatus: (orderId: string, nextStatus?: OrderStatus) => void;
  findOrder: (query: string) => OrderRecord | undefined;
  addReview: (input: Omit<ProductReview, 'id' | 'createdAt'>) => ProductReview;
  getReviewsForProduct: (slug: string) => ProductReview[];
  hasReviewedOrderItem: (orderId: string, productSlug: string) => boolean;
}

const ORDERS_STORAGE_KEY = 'ceracare-orders';
const REVIEWS_STORAGE_KEY = 'ceracare-reviews';

const OrderContext = createContext<OrderContextValue | null>(null);

export function OrderProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedOrders = JSON.parse(
        localStorage.getItem(ORDERS_STORAGE_KEY) ?? '[]'
      );
      if (Array.isArray(savedOrders)) {
        setOrders(savedOrders);
      }
    } catch {
      // ignore corrupted storage
    }

    try {
      const savedReviews = JSON.parse(
        localStorage.getItem(REVIEWS_STORAGE_KEY) ?? '[]'
      );
      if (Array.isArray(savedReviews)) {
        setReviews(savedReviews);
      }
    } catch {
      // ignore corrupted storage
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    }
  }, [orders, hydrated]);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
    }
  }, [reviews, hydrated]);

  const addOrder = useCallback(
    (order: Omit<OrderRecord, 'createdAt' | 'updatedAt' | 'status'>) => {
      const now = new Date().toISOString();
      const record: OrderRecord = {
        ...order,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      setOrders((prev) => [record, ...prev]);
      return record;
    },
    []
  );

  const advanceOrderStatus = useCallback(
    (orderId: string, explicitStatus?: OrderStatus) => {
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order;
          const next = explicitStatus ?? NEXT_ORDER_STATUS[order.status];
          if (!next) return order;
          return {
            ...order,
            status: next,
            updatedAt: new Date().toISOString(),
          };
        })
      );
    },
    []
  );

  const findOrder = useCallback(
    (query: string) => {
      const normalized = query.trim().toLowerCase();
      if (!normalized) return undefined;
      return orders.find(
        (o) =>
          o.id.toLowerCase() === normalized ||
          o.phone.replace(/\s/g, '').toLowerCase() === normalized
      );
    },
    [orders]
  );

  const addReview = useCallback(
    (input: Omit<ProductReview, 'id' | 'createdAt'>) => {
      const review: ProductReview = {
        ...input,
        id: 'RV' + Date.now().toString(36),
        createdAt: new Date().toISOString(),
      };
      setReviews((prev) => [review, ...prev]);
      return review;
    },
    []
  );

  const getReviewsForProduct = useCallback(
    (slug: string) => reviews.filter((r) => r.productSlug === slug),
    [reviews]
  );

  const hasReviewedOrderItem = useCallback(
    (orderId: string, productSlug: string) =>
      reviews.some(
        (r) => r.orderId === orderId && r.productSlug === productSlug
      ),
    [reviews]
  );

  const value = useMemo<OrderContextValue>(
    () => ({
      orders,
      reviews,
      addOrder,
      advanceOrderStatus,
      findOrder,
      addReview,
      getReviewsForProduct,
      hasReviewedOrderItem,
    }),
    [
      orders,
      reviews,
      addOrder,
      advanceOrderStatus,
      findOrder,
      addReview,
      getReviewsForProduct,
      hasReviewedOrderItem,
    ]
  );

  return (
    <OrderContext.Provider value={value}>{children}</OrderContext.Provider>
  );
}

export function useOrders(): OrderContextValue {
  const ctx = useContext(OrderContext);
  if (!ctx) {
    throw new Error('useOrders must be used inside OrderProvider');
  }
  return ctx;
}
