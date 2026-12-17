
import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from "react-router-dom";
import Index from "./pages/Index";
import { CartProvider } from "./contexts/CartContext";
import { WishlistProvider } from "./contexts/WishlistContext";
import { AuthProvider } from "./contexts/AuthContext";
import { AddressProvider } from "./contexts/AddressContext";
import { CompareProvider } from "./contexts/CompareContext";
import { SiteSettingsProvider } from "./contexts/SiteSettingsContext";
import ProtectedRoute from "./components/ProtectedRoute";
import PageSeoManager from "./components/PageSeoManager";
import ScrollToTop from "./components/ScrollToTop";
import ErrorBoundary from "./components/ErrorBoundary";
import FloatingWhatsApp from "./components/FloatingWhatsApp";
import CompareTray from "./components/CompareTray";
import { LEGAL_PAGE_ROUTES, LEGACY_LEGAL_REDIRECTS } from "./constants/legal-pages";
import { UI_CODE } from "./services/site-settings.service";

const NotFound = lazy(() => import("./pages/NotFound"));
const Shop = lazy(() => import("./pages/Shop"));
const Contact = lazy(() => import("./pages/Contact"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const CategoryPage = lazy(() => import("./pages/CategoryPage"));
const Account = lazy(() => import("./pages/Account"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const PaymentResult = lazy(() => import("./pages/PaymentResult"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Order = lazy(() => import("./pages/Order"));
const OrderDetail = lazy(() => import("./pages/OrderDetail"));
const OrderPayment = lazy(() => import("./pages/OrderPayment"));
const Orders = lazy(() => import("./pages/Orders"));
const Addresses = lazy(() => import("./pages/Addresses"));
const PaymentMethods = lazy(() => import("./pages/PaymentMethods"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const LegalPage = lazy(() => import("./pages/LegalPage"));

const PageFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="w-9 h-9 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
  </div>
);

const IyzicoReturnRedirect = () => {
  const [searchParams] = useSearchParams();
  const qs = searchParams.toString();
  return <Navigate to={qs ? `/payment/result?${qs}` : "/payment/result"} replace />;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 dakika
    },
    mutations: {
      retry: 1,
    },
  },
});

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} storageKey={UI_CODE ? `theme-${UI_CODE}` : "theme"}>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <SiteSettingsProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <AddressProvider>
            <CompareProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <ErrorBoundary>
              <ScrollToTop />
              <PageSeoManager />
              <FloatingWhatsApp />
              <CompareTray />
              <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/contact" element={<Contact />} />
                {LEGAL_PAGE_ROUTES.map(({ slug, path }) => (
                  <Route key={slug} path={path} element={<LegalPage slug={slug} />} />
                ))}
                {LEGACY_LEGAL_REDIRECTS.map(({ from, to }) => (
                  <Route key={from} path={from} element={<Navigate to={to} replace />} />
                ))}
                <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
                <Route path="/returns" element={<Navigate to="/delivery-returns" replace />} />
                <Route path="/shipping" element={<Navigate to="/delivery-returns" replace />} />
                <Route path="/faq" element={<Navigate to="/contact#faq" replace />} />
                <Route path="/terms" element={<Navigate to="/distance-selling" replace />} />
                <Route
                  path="/pre-information-form"
                  element={<Navigate to="/pre-information" replace />}
                />
                <Route path="/cookies" element={<Navigate to="/privacy" replace />} />
                <Route path="/account/orders" element={<Navigate to="/orders" replace />} />
                <Route path="/account/wishlist" element={<Navigate to="/wishlist" replace />} />
                <Route
                  path="/track-order"
                  element={
                    <ProtectedRoute>
                      <Navigate to="/orders" replace />
                    </ProtectedRoute>
                  }
                />
                <Route path="/product/:id" element={<ProductDetail />} />
                <Route path="/categories" element={<CategoryPage />} />
                <Route path="/category/:categoryName" element={<CategoryPage />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/payment/result" element={<ProtectedRoute><PaymentResult /></ProtectedRoute>} />
                <Route path="/iyzico/return" element={<IyzicoReturnRedirect />} />
                <Route path="/wishlist" element={<Wishlist />} />

                {/* Protected Routes */}
                <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
                <Route path="/order" element={<ProtectedRoute><Order /></ProtectedRoute>} />
                <Route path="/order/payment" element={<ProtectedRoute><OrderPayment /></ProtectedRoute>} />
                <Route path="/account/*" element={<ProtectedRoute><Account /></ProtectedRoute>} />
                <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
                <Route path="/order/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
                <Route path="/addresses" element={<ProtectedRoute><Addresses /></ProtectedRoute>} />
                <Route path="/payment-methods" element={<ProtectedRoute><PaymentMethods /></ProtectedRoute>} />

              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
              </Routes>
              </Suspense>
              </ErrorBoundary>
            </BrowserRouter>
            </CompareProvider>
          </AddressProvider>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
      </SiteSettingsProvider>
    </TooltipProvider>
  </QueryClientProvider>
  </ThemeProvider>
);

export default App;
