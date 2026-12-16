import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { MainLayout } from './components/layout/MainLayout';
import { ToastViewport } from './components/motion/ToastViewport';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AboutPage } from './pages/AboutPage';
import { ArchivePage } from './pages/ArchivePage';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import { CategoryPage } from './pages/CategoryPage';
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
