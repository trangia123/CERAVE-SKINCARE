import { useEffect } from 'react';
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { Toaster } from 'sonner';
import { AnalyticsProvider, useAnalytics } from './context/AnalyticsContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { OrderProvider } from './context/OrderContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ConsentBanner } from './components/ConsentBanner';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { ContactPage } from './pages/ContactPage';
import { PolicyPage } from './pages/PolicyPage';
import { AuthPage } from './pages/AuthPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  const { trackPageView } = useAnalytics();

  useEffect(() => {
    window.scrollTo({ top: 0 });
    trackPageView(pathname);
  }, [pathname, trackPageView]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <AnalyticsProvider>
        <AuthProvider>
          <CartProvider>
            <OrderProvider>
              <ScrollToTop />
              <div className="flex min-h-screen flex-col bg-background text-foreground">
                <Header />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/gioi-thieu" element={<AboutPage />} />
                    <Route path="/san-pham" element={<ProductsPage />} />
                    <Route
                      path="/san-pham/:slug"
                      element={<ProductDetailPage />}
                    />
                    <Route path="/gio-hang" element={<CartPage />} />
                    <Route path="/dat-hang" element={<CheckoutPage />} />
                    <Route
                      path="/theo-doi-don-hang"
                      element={<OrderTrackingPage />}
                    />
                    <Route path="/lien-he" element={<ContactPage />} />
                    <Route path="/chinh-sach/:slug" element={<PolicyPage />} />
                    <Route path="/auth" element={<AuthPage />} />
                    <Route path="/tai-khoan" element={<AccountPage />} />
                    <Route path="/admin" element={<AdminDashboardPage />} />
                    <Route path="*" element={<HomePage />} />
                  </Routes>
                </main>
                <Footer />
              </div>
              <ConsentBanner />
              <Toaster position="bottom-right" richColors />
            </OrderProvider>
          </CartProvider>
        </AuthProvider>
      </AnalyticsProvider>
    </BrowserRouter>
  );
}
