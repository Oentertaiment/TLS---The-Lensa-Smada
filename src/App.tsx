import { lazy, Suspense, useEffect } from 'react';
import { Analytics } from '@vercel/analytics/react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { RequireAccessLevel, RequireAuth } from './components/cms/CmsGuards';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LoadingState } from './components/common/LoadingState';
import { MainLayout } from './components/layout/MainLayout';
import { ToastViewport } from './components/motion/ToastViewport';
import { TravelingTooltipProvider } from './components/motion/TravelingTooltip';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AboutPage } from './pages/AboutPage';
import { ArchivePage } from './pages/ArchivePage';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import { AuthorPage } from './pages/AuthorPage';
import { CategoryPage } from './pages/CategoryPage';
import { ContactPage } from './pages/ContactPage';
import { EditorialGuidelinesPage } from './pages/EditorialGuidelinesPage';
import { EditorialTeamPage } from './pages/EditorialTeamPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MultimediaPage } from './pages/MultimediaPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { SavedArticlesPage } from './pages/SavedArticlesPage';
import { SearchResultsPage } from './pages/SearchResultsPage';
import { TopicPage } from './pages/TopicPage';

const CmsLayout = lazy(() =>
  import('./components/cms/CmsLayout').then((m) => ({ default: m.CmsLayout })),
);
const CmsDashboardPage = lazy(() =>
  import('./pages/cms/CmsDashboardPage').then((m) => ({
    default: m.CmsDashboardPage,
  })),
);
const CmsArticlesPage = lazy(() =>
  import('./pages/cms/CmsArticlesPage').then((m) => ({
    default: m.CmsArticlesPage,
  })),
);
const CmsMediaPage = lazy(() =>
  import('./pages/cms/CmsMediaPage').then((m) => ({ default: m.CmsMediaPage })),
);
const CmsMultimediaPage = lazy(() =>
  import('./pages/cms/CmsMultimediaPage').then((m) => ({
    default: m.CmsMultimediaPage,
  })),
);
const CmsTeamPage = lazy(() =>
  import('./pages/cms/CmsTeamPage').then((m) => ({ default: m.CmsTeamPage })),
);
const CmsInboxPage = lazy(() =>
  import('./pages/cms/CmsInboxPage').then((m) => ({ default: m.CmsInboxPage })),
);
const CmsPagesEditorPage = lazy(() =>
  import('./pages/cms/CmsPagesEditorPage').then((m) => ({
    default: m.CmsPagesEditorPage,
  })),
);
const CmsUsersPage = lazy(() =>
  import('./pages/cms/CmsUsersPage').then((m) => ({ default: m.CmsUsersPage })),
);
const CmsAccountPage = lazy(() =>
  import('./pages/cms/CmsAccountPage').then((m) => ({
    default: m.CmsAccountPage,
  })),
);

function ScrollToTopOnRouteChange() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function CmsFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <LoadingState label="Memuat ruang web..." rows={4} />
    </div>
  );
}

function RedirectWithQuery({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

function RoutedApp() {
  const { pathname } = useLocation();

  return (
    <ErrorBoundary resetKey={pathname}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/homepage" element={<RedirectWithQuery to="/" />} />
          <Route
            path="/berita"
            element={<CategoryPage categorySlug="berita" />}
          />
          <Route
            path="/kegiatan-sekolah"
            element={<CategoryPage categorySlug="kegiatan-sekolah" />}
          />
          <Route
            path="/prestasi"
            element={<CategoryPage categorySlug="prestasi" />}
          />
          <Route
            path="/cerita-siswa"
            element={<CategoryPage categorySlug="cerita-siswa" />}
          />
          <Route
            path="/opini"
            element={<CategoryPage categorySlug="opini" />}
          />
          <Route path="/multimedia" element={<MultimediaPage />} />
          <Route path="/artikel" element={<ArticleDetailPage />} />
          <Route path="/artikel/:slug" element={<ArticleDetailPage />} />
          <Route path="/penulis/:name" element={<AuthorPage />} />
          <Route path="/topik/:tag" element={<TopicPage />} />
          <Route path="/tersimpan" element={<SavedArticlesPage />} />
          <Route path="/search" element={<SearchResultsPage />} />
          <Route path="/cari" element={<RedirectWithQuery to="/search" />} />
          <Route path="/arsip" element={<ArchivePage />} />
          <Route
            path="/arsip-digital"
            element={<RedirectWithQuery to="/arsip" />}
          />
          <Route path="/tentang-kami" element={<AboutPage />} />
          <Route path="/tim-redaksi" element={<EditorialTeamPage />} />
          <Route path="/kontak" element={<ContactPage />} />
          <Route path="/kebijakan-privasi" element={<PrivacyPolicyPage />} />
          <Route
            path="/pedoman-redaksi"
            element={<EditorialGuidelinesPage />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/redaksi"
          element={
            <RequireAuth>
              <Suspense fallback={<CmsFallback />}>
                <CmsLayout />
              </Suspense>
            </RequireAuth>
          }
        >
          <Route index element={<CmsDashboardPage />} />
          <Route path="artikel" element={<CmsArticlesPage />} />
          <Route path="media" element={<CmsMediaPage />} />
          <Route path="multimedia" element={<CmsMultimediaPage />} />
          <Route
            path="tim"
            element={
              <RequireAccessLevel allowedLevels={['SUPER_ADMIN', 'EDITOR']}>
                <CmsTeamPage />
              </RequireAccessLevel>
            }
          />
          <Route
            path="pesan"
            element={
              <RequireAccessLevel allowedLevels={['SUPER_ADMIN', 'EDITOR']}>
                <CmsInboxPage />
              </RequireAccessLevel>
            }
          />
          <Route
            path="halaman"
            element={
              <RequireAccessLevel allowedLevels={['SUPER_ADMIN', 'EDITOR']}>
                <CmsPagesEditorPage />
              </RequireAccessLevel>
            }
          />
          <Route
            path="pengguna"
            element={
              <RequireAccessLevel allowedLevels={['SUPER_ADMIN']}>
                <CmsUsersPage />
              </RequireAccessLevel>
            }
          />
          <Route path="akun" element={<CmsAccountPage />} />
          <Route path="*" element={<Navigate to="/redaksi" replace />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <TravelingTooltipProvider>
          <BrowserRouter>
            <ScrollToTopOnRouteChange />
            <RoutedApp />
          </BrowserRouter>
          <ToastViewport />
        </TravelingTooltipProvider>
      </AuthProvider>
      <Analytics />
    </ToastProvider>
  );
}

export default App;
