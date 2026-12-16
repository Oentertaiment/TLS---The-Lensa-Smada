import { useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { RequireAccessLevel, RequireAuth } from './components/cms/CmsGuards';
import { CmsLayout } from './components/cms/CmsLayout';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { MainLayout } from './components/layout/MainLayout';
import { ToastViewport } from './components/motion/ToastViewport';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AboutPage } from './pages/AboutPage';
import { ArchivePage } from './pages/ArchivePage';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import { CategoryPage } from './pages/CategoryPage';
import { CmsAccountPage } from './pages/cms/CmsAccountPage';
import { CmsArticlesPage } from './pages/cms/CmsArticlesPage';
import { CmsDashboardPage } from './pages/cms/CmsDashboardPage';
import { CmsInboxPage } from './pages/cms/CmsInboxPage';
import { CmsMediaPage } from './pages/cms/CmsMediaPage';
import { CmsMultimediaPage } from './pages/cms/CmsMultimediaPage';
import { CmsPagesEditorPage } from './pages/cms/CmsPagesEditorPage';
import { CmsTeamPage } from './pages/cms/CmsTeamPage';
import { CmsUsersPage } from './pages/cms/CmsUsersPage';
import { ContactPage } from './pages/ContactPage';
import { EditorialGuidelinesPage } from './pages/EditorialGuidelinesPage';
import { EditorialTeamPage } from './pages/EditorialTeamPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MultimediaPage } from './pages/MultimediaPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { SearchResultsPage } from './pages/SearchResultsPage';

function ScrollToTopOnRouteChange() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function RoutedApp() {
  const { pathname } = useLocation();

  return (
    <ErrorBoundary resetKey={pathname}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/homepage" element={<HomePage />} />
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
          <Route path="/search" element={<SearchResultsPage />} />
          <Route path="/cari" element={<SearchResultsPage />} />
          <Route path="/arsip" element={<ArchivePage />} />
          <Route path="/arsip-digital" element={<ArchivePage />} />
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
              <CmsLayout />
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
        <BrowserRouter>
          <ScrollToTopOnRouteChange />
          <RoutedApp />
        </BrowserRouter>
        <ToastViewport />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
