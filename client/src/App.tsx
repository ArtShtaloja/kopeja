import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import { AuthProvider, RequireAuth } from '@/lib/auth';

const LandingPage = lazy(() => import('@/pages/landing/LandingPage'));
const LoginPage = lazy(() => import('@/pages/login/LoginPage'));
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'));
const CowsListPage = lazy(() => import('@/pages/cows/CowsListPage'));
const CowFormPage = lazy(() => import('@/pages/cows/CowFormPage'));
const CowProfilePage = lazy(() => import('@/pages/cows/CowProfilePage'));
const FlocksListPage = lazy(() => import('@/pages/chickens/FlocksListPage'));
const FlockFormPage = lazy(() => import('@/pages/chickens/FlockFormPage'));
const FlockProfilePage = lazy(() => import('@/pages/chickens/FlockProfilePage'));
const HealthPage = lazy(() => import('@/pages/placeholders/HealthPage'));
const FeedingPage = lazy(() => import('@/pages/placeholders/FeedingPage'));
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

function PageLoader() {
  return (
    <div className="grid min-h-[40vh] place-items-center">
      <div className="size-9 animate-spin rounded-full border-4 border-forest-200 border-t-forest-700" />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/hyr" element={<LoginPage />} />

          {/* Everything below requires a logged-in user */}
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/paneli" element={<DashboardPage />} />
              <Route path="/lopet" element={<CowsListPage />} />
              <Route path="/lopet/e-re" element={<CowFormPage />} />
              <Route path="/lopet/:id" element={<CowProfilePage />} />
              <Route path="/lopet/:id/ndrysho" element={<CowFormPage />} />
              <Route path="/pulat" element={<FlocksListPage />} />
              <Route path="/pulat/e-re" element={<FlockFormPage />} />
              <Route path="/pulat/:id" element={<FlockProfilePage />} />
              <Route path="/pulat/:id/ndrysho" element={<FlockFormPage />} />
              <Route path="/shendeti" element={<HealthPage />} />
              <Route path="/ushqimi" element={<FeedingPage />} />
              <Route path="/cilesimet" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="/app" element={<Navigate to="/paneli" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
