import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/admin/ProtectedRoute';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { Layout } from './components/layout/Layout';
import { ScrollToTop } from './components/layout/ScrollToTop';
import { MotionConfig } from 'motion/react';
import { ModeProvider } from './contexts/ModeContext';
import { AuthProvider } from './contexts/AuthContext';
import { SettingsProvider } from './contexts/SettingsContext';
import Auth from './screens/Auth';
import Contact from './screens/Contact';
import Home from './screens/Home';
import Listings from './screens/Listings';
import NotFound from './screens/NotFound';
import SellProperty from './screens/SellProperty';
import Services from './screens/Services';
import SingleProperty from './screens/SingleProperty';

const Explore = lazy(() => import('./screens/Explore'));

const AdminLogin = lazy(() =>
  import('./screens/admin/AdminLogin').then((m) => ({
    default: m.AdminLogin,
  })),
);

const AdminDashboard = lazy(() =>
  import('./screens/admin/AdminDashboard').then((m) => ({
    default: m.AdminDashboard,
  })),
);

function AdminLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-subtle text-muted">
      <div className="flex items-center gap-3">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" />
        <span className="text-sm font-medium">Loading admin workspace...</span>
      </div>
    </div>
  );
}

function ExploreLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface text-muted">
      <div className="flex items-center gap-3">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        <span className="text-sm font-medium">Loading Gurgaon Flat Finder…</span>
      </div>
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <ModeProvider>
      <MotionConfig reducedMotion="user">
      <AuthProvider>
        <SettingsProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route
                path="/admin/login"
                element={
                  <Suspense fallback={<AdminLoadingFallback />}>
                    <AdminLogin />
                  </Suspense>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminDashboard />
                    </Suspense>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/"
                element={
                  <Layout>
                    <Home />
                  </Layout>
                }
              />
              <Route
                path="/explore"
                element={
                  <Suspense fallback={<ExploreLoadingFallback />}>
                    <Explore />
                  </Suspense>
                }
              />
              <Route
                path="/gurgaon-finder"
                element={<Navigate to="/explore" replace />}
              />
              <Route
                path="/listings"
                element={
                  <Layout>
                    <Listings />
                  </Layout>
                }
              />
              <Route
                path="/property/:slug"
                element={
                  <Layout>
                    <SingleProperty />
                  </Layout>
                }
              />
              <Route
                path="/services"
                element={
                  <Layout>
                    <Services />
                  </Layout>
                }
              />
              <Route
                path="/sell"
                element={
                  <Layout>
                    <SellProperty />
                  </Layout>
                }
              />
              <Route
                path="/contact"
                element={
                  <Layout>
                    <Contact />
                  </Layout>
                }
              />
              <Route
                path="/login"
                element={
                  <Layout>
                    <Auth mode="login" />
                  </Layout>
                }
              />
              <Route
                path="/signup"
                element={
                  <Layout>
                    <Auth mode="signup" />
                  </Layout>
                }
              />
              <Route path="/testimonials" element={<Navigate to="/" replace />} />
              <Route
                path="*"
                element={
                  <Layout>
                    <NotFound />
                  </Layout>
                }
              />
            </Routes>
          </BrowserRouter>
        </SettingsProvider>
      </AuthProvider>
      </MotionConfig>
      </ModeProvider>
    </ErrorBoundary>
  );
}

export default App;
