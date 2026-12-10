import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { findProduct, type Product } from '../data/products';

export interface CartEntry {
  slug: string;
  qty: number;
}

export interface CartLine {
  product: Product;
  qty: number;
}

interface CartContextValue {
  lines: CartLine[];
  count: number;
  total: number;
  add: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'ceracare-cart';

export function CartProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<CartEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
      if (Array.isArray(saved)) {
        setEntries(
          saved.filter(
            (item): item is CartEntry =>
              typeof item?.slug === 'string' && typeof item?.qty === 'number'
          )
        );
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    }
  }, [entries, hydrated]);

  const add = useCallback((slug: string, qty = 1) => {
    setEntries((prev) =>
      prev.find((item) => item.slug === slug)
        ? prev.map((item) =>
            item.slug === slug ? { ...item, qty: item.qty + qty } : item
          )
        : [...prev, { slug, qty }]
    );
  }, []);

  const setQty = useCallback((slug: string, qty: number) => {
    setEntries((prev) =>
      qty <= 0
        ? prev.filter((item) => item.slug !== slug)
        : prev.map((item) =>
            item.slug === slug ? { ...item, qty } : item
          )
    );
  }, []);

  const remove = useCallback((slug: string) => {
    setEntries((prev) => prev.filter((item) => item.slug !== slug));
  }, []);

  const clear = useCallback(() => {
    setEntries([]);
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const lines: CartLine[] = [];
    for (const entry of entries) {
      const product = findProduct(entry.slug);
      if (product) {
        lines.push({ product, qty: entry.qty });
      }
    }
    const count = lines.reduce((sum, l) => sum + l.qty, 0);
    const total = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
    return { lines, count, total, add, setQty, remove, clear };
  }, [entries, add, setQty, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
