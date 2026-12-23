import type { ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../data/navigation';
import type { AuthAccessLevel } from '../../types/editorial';
import { LoadingState } from '../common/LoadingState';

export function RequireAuth({ children }: { children?: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7F7FA] dark:bg-[#0A0A0C] flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Memverifikasi sesi Ruang Web..." rows={3} />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to={ROUTES.LOGIN} state={{ from }} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

export interface RequireAccessLevelProps {
  allowedLevels: readonly AuthAccessLevel[];
  children: ReactNode;
}

export function RequireAccessLevel({
  allowedLevels,
  children,
}: RequireAccessLevelProps) {
  const { user } = useAuth();

  if (!user || !allowedLevels.includes(user.accessLevel)) {
    return (
      <div
        role="alert"
        className="tls-card relative overflow-hidden p-6 sm:p-8 max-w-2xl mx-auto space-y-4 border-l-4 border-l-[#B91C1C]"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="w-6 h-6 shrink-0 mt-0.5 text-[#B91C1C] dark:text-[#FCA5A5]"
            aria-hidden="true"
          />
          <div className="space-y-2 min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#B91C1C] dark:text-[#FCA5A5]">
              403 • Akses Dibatasi
            </p>
            <h1 className="font-sans text-xl sm:text-2xl font-black uppercase text-[#0A0A0C] dark:text-[#FFFFFF]">
              Izin Tidak Mencukupi
            </h1>
            <p className="text-sm text-[#5C5C66] dark:text-[#A1A1AA] leading-relaxed">
              Halaman ini hanya dapat diakses oleh akun dengan level akses{' '}
              <strong className="text-[#0A0A0C] dark:text-[#FFFFFF]">
                {allowedLevels.join(' / ')}
              </strong>
              . Akun Anda saat ini masuk sebagai{' '}
              <strong className="text-[#0A0A0C] dark:text-[#FFFFFF]">
                {user?.editorialRole === 'Pemimpin Ekskul Jurnalistik'
                  ? 'Pengelola Web'
                  : (user?.editorialRole ?? 'Pengelola Web')}{' '}
                ({user?.accessLevel ?? '-'})
              </strong>
              .
            </p>
            <div className="pt-2">
              <Link
                to={ROUTES.REDAKSI}
                className="tls-btn-primary tls-pressable cursor-pointer inline-flex items-center px-5 py-2.5 min-h-[44px] text-xs font-extrabold uppercase tracking-wider rounded-full"
              >
                Kembali ke Ringkasan Web
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
