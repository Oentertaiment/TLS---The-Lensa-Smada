import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Info,
  LayoutDashboard,
  Loader2,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { TlsLogo } from '../components/brand/TlsLogo';
import { AnimatedSuccessCheck } from '../components/motion/AnimatedSuccessCheck';
import { ConfettiBurst } from '../components/motion/ConfettiBurst';
import { IconSwap } from '../components/motion/IconSwap';
import { PageTransition } from '../components/motion/PageTransition';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ROUTES } from '../data/navigation';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { apiClient } from '../services/apiClient';
import { authService } from '../services/authService';
import type { LoginValidationResult } from '../types/editorial';
import { cn } from '../utils/cn';

const LOGIN_SCOPED_STYLES = `
@keyframes tlsLoginUnitIntro {
  0% {
    opacity: 0;
    transform: translateY(-20px) scale(0.97);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes tlsLoginFormReveal {
  0% {
    opacity: 0;
    transform: translateY(16px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes tlsLoginSuccessEnter {
  0% {
    opacity: 0;
    transform: translateY(10px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

.tls-login-unit {
  animation: tlsLoginUnitIntro 560ms cubic-bezier(0.23, 1, 0.32, 1) both;
}

.tls-login-card {
  animation: tlsLoginFormReveal 380ms cubic-bezier(0.23, 1, 0.32, 1) 340ms both;
}

.tls-login-success {
  animation: tlsLoginSuccessEnter 260ms cubic-bezier(0.23, 1, 0.32, 1) both;
}

@media (prefers-reduced-motion: reduce) {
  .tls-login-unit,
  .tls-login-card,
  .tls-login-success {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
}
`;

const ACCESS_LEVEL_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin Web',
  EDITOR: 'Editor Web',
  CONTRIBUTOR: 'Kontributor Web',
};

const ROLE_DISPLAY_LABELS: Record<string, string> = {
  'Pemimpin Ekskul Jurnalistik': 'Pengelola Web',
};

function formatDisplayName(name: string): string {
  return name.trim().toLowerCase() === 'ketua jurnalistik'
    ? 'Pengelola Website'
    : name;
}

export function LoginPage() {
  const isRestMode = apiClient.isRestMode();
  const { user, isAuthenticated, isLoading: isSessionLoading, login, logout } =
    useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const redirectFrom =
    typeof (location.state as { from?: unknown } | null)?.from === 'string'
      ? ((location.state as { from: string }).from || null)
      : null;

  useDocumentMeta({
    title: 'Login — Youth Broadcasting Corporation (YBC)',
    description: isRestMode
      ? 'Halaman masuk akun internal redaksi Youth Broadcasting Corporation (YBC).'
      : 'Halaman masuk redaksi Youth Broadcasting Corporation (Simulasi Demo Frontend).',
    canonicalPath: ROUTES.LOGIN,
  });

  const prefersReducedMotion = useReducedMotion();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    LoginValidationResult['errors']
  >({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorShakeKey, setErrorShakeKey] = useState(0);
  const [successBurstKey, setSuccessBurstKey] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const { showToast } = useToast();

  const isMountedRef = useRef(true);
  const usernameInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const clearFieldError = (field: 'username' | 'password') => {
    setFieldErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (authError) {
      setAuthError(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setAuthError(null);

    const validation = authService.validateLoginCredentials(username, password);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setErrorShakeKey((prev) => prev + 1);
      if (validation.errors.username) {
        usernameInputRef.current?.focus();
      } else if (validation.errors.password) {
        passwordInputRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const result = await login(username, password);
      if (!isMountedRef.current) {
        return;
      }

      if (!result.success) {
        setAuthError(result.message);
        if (result.fields) {
          setFieldErrors(result.fields);
        }
        setErrorShakeKey((prev) => prev + 1);
      } else {
        setStatusMessage(result.message);
        setPassword('');
        setSuccessBurstKey((prev) => prev + 1);
        showToast({
          tone: 'success',
          title:
            result.mode === 'rest'
              ? 'Login Redaksi Berhasil'
              : 'Simulasi Login Berhasil',
          description: `Masuk sebagai ${result.user?.displayName ?? 'Anggota Redaksi'} (${result.user?.editorialRole ?? 'Redaksi'}).`,
        });
        if (redirectFrom && redirectFrom.startsWith('/redaksi')) {
          navigate(redirectFrom, { replace: true });
        }
      }
    } catch {
      if (!isMountedRef.current) {
        return;
      }
      setErrorShakeKey((prev) => prev + 1);
      setAuthError(
        'Terjadi kendala saat menghubungi server autentikasi. Silakan coba lagi.',
      );
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      if (!isMountedRef.current) return;
      setUsername('');
      setPassword('');
      setShowPassword(false);
      setFieldErrors({});
      setAuthError(null);
      setStatusMessage(null);
      showToast({
        tone: 'info',
        title: 'Sesi Redaksi Diakhiri',
        description: 'Anda telah keluar dari akun redaksi Youth Broadcasting Corporation.',
      });
      window.requestAnimationFrame(() => {
        usernameInputRef.current?.focus();
      });
    } finally {
      if (isMountedRef.current) {
        setIsLoggingOut(false);
      }
    }
  };

  return (
    <PageTransition>
      <ConfettiBurst burstKey={successBurstKey} />
      <div className="relative min-h-screen min-h-[100dvh] flex flex-col bg-[#0A0A0C] text-[#FFFFFF] overflow-x-clip pt-[env(safe-area-inset-top,0px)]">
        <style>{LOGIN_SCOPED_STYLES}</style>

        <svg
          aria-hidden="true"
          viewBox="0 0 1440 720"
          preserveAspectRatio="none"
          className="pointer-events-none fixed inset-0 w-full h-full opacity-20 z-0"
        >
          <path
            d="M-80 560 C 200 320, 420 180, 680 340 C 900 480, 1140 520, 1520 220"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        </svg>

        <header className="relative z-10 border-b border-white/10 bg-[#0A0A0C]">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
            <Link
              to={ROUTES.HOME}
              className="cursor-pointer inline-flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#FFFFFF] hover:text-[#EEFF73] transition-colors min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EEFF73]"
            >
              <ArrowLeft
                className="w-4 h-4 text-[#EEFF73]"
                aria-hidden="true"
              />
              <span>Kembali ke Homepage</span>
            </Link>
            <span className="text-xs uppercase tracking-widest text-[#EEFF73] font-extrabold">
              Portal Pengelola Web
            </span>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="relative z-10 flex-1 flex items-center justify-center px-4 py-8 sm:py-10"
        >
          <div className="w-full max-w-md space-y-6 min-w-0">
            <div
              className={cn(
                'flex justify-center',
                !prefersReducedMotion && 'tls-login-unit',
              )}
            >
              <span className="inline-flex justify-center max-[380px]:scale-[0.94] origin-center">
                <TlsLogo variant="dark" size="lg" showTagline />
              </span>
            </div>

            <section
              aria-labelledby="tls-login-heading"
              className={cn(
                'relative overflow-hidden bg-[#FFFFFF] text-[#0A0A0C] border border-white p-6 sm:p-8 shadow-2xl rounded-2xl',
                !prefersReducedMotion && 'tls-login-card',
              )}
            >
              <span
                aria-hidden="true"
                className="tls-accent-rule absolute top-0 left-0 right-0 h-[4px]"
              />

              <div className="space-y-1">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5D2BFF]">
                  Akses Pengelola Web
                </p>
                <h1
                  id="tls-login-heading"
                  className="font-sans text-2xl sm:text-3xl font-black uppercase text-[#0A0A0C]"
                >
                  {isAuthenticated ? 'Account Status' : 'Login'}
                </h1>
              </div>

              {!isRestMode && (
                <aside
                  role="note"
                  aria-label="Pemberitahuan Simulasi Demo"
                  className="mt-4 flex items-start gap-2.5 bg-[#F4F4F6] border border-[#E6E6EA] border-l-4 border-l-[#5D2BFF] p-3 text-xs text-[#0A0A0C] leading-relaxed rounded-xl"
                >
                  <Info
                    className="w-4 h-4 shrink-0 mt-0.5 text-[#5D2BFF]"
                    aria-hidden="true"
                  />
                  <p>
                    <strong>Mode Demo Frontend:</strong> Saat ini aplikasi
                    berjalan tanpa koneksi REST API.
                  </p>
                </aside>
              )}

              {isSessionLoading ? (
                <div
                  role="status"
                  className="mt-6 py-6 flex flex-col items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5C5C66]"
                >
                  <Loader2
                    className="w-5 h-5 animate-spin text-[#5D2BFF]"
                    aria-hidden="true"
                  />
                  <span>Memeriksa sesi redaksi...</span>
                </div>
              ) : isAuthenticated && user ? (
                <div
                  role="status"
                  aria-live="polite"
                  className={cn(
                    'mt-5 space-y-4',
                    !prefersReducedMotion && 'tls-login-success',
                  )}
                >
                  <div className="border border-[#166534]/30 border-l-4 border-l-[#15803D] bg-[#F0FDF4] p-4 space-y-3 rounded-xl">
                    <div className="flex items-start gap-2.5">
                      <span className="shrink-0 mt-0.5 text-[#15803D]">
                        <AnimatedSuccessCheck size={20} />
                      </span>
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm font-bold text-[#14532D]">
                          Sesi Website Aktif
                        </p>
                        <p className="text-xs sm:text-sm text-[#166534] leading-relaxed">
                          {statusMessage ??
                            `Anda sedang masuk sebagai ${formatDisplayName(user.displayName)}.`}
                        </p>
                      </div>
                    </div>

                    <dl className="pt-2.5 border-t border-[#166534]/20 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <dt className="text-[#5C5C66]">Nama Tampilan</dt>
                        <dd className="font-bold text-[#0A0A0C] break-words">
                          {formatDisplayName(user.displayName)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#5C5C66]">Nama Pengguna</dt>
                        <dd className="font-mono font-bold text-[#0A0A0C] break-all">
                          @{user.username}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#5C5C66]">Peran Pengelola Web</dt>
                        <dd className="font-bold text-[#5D2BFF]">
                          {ROLE_DISPLAY_LABELS[user.editorialRole] ??
                            user.editorialRole}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#5C5C66]">Level Akses</dt>
                        <dd className="font-bold text-[#0A0A0C]">
                          {ACCESS_LEVEL_LABELS[user.accessLevel] ??
                            user.accessLevel}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex items-start gap-2.5 bg-[#F4F4F6] border border-[#E6E6EA] p-3 rounded-xl text-xs text-[#5C5C66] leading-relaxed">
                    <ShieldCheck
                      className="w-4 h-4 shrink-0 mt-0.5 text-[#5D2BFF]"
                      aria-hidden="true"
                    />
                    <p>
                      Sesi dilindungi cookie <code className="font-mono">HttpOnly</code>{' '}
                      dan terhubung penuh ke Ruang Web (CMS) Youth Broadcasting Corporation.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to={redirectFrom && redirectFrom.startsWith('/redaksi') ? redirectFrom : ROUTES.REDAKSI}
                      className="tls-pressable cursor-pointer flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] bg-[#5D2BFF] hover:bg-[#0A0A0C] text-[#FFFFFF] text-xs font-extrabold uppercase tracking-wider transition-all rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D2BFF]"
                    >
                      <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                      <span>Ruang Web</span>
                    </Link>
                    <Link
                      to={ROUTES.HOME}
                      className="tls-pressable cursor-pointer inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] bg-[#0A0A0C] hover:bg-[#5D2BFF] text-[#FFFFFF] text-xs font-extrabold uppercase tracking-wider transition-all rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A0A0C]"
                    >
                      Homepage
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      disabled={isLoggingOut}
                      className="tls-pressable cursor-pointer inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] border border-[#B91C1C]/40 text-[#991B1B] hover:bg-[#FEF2F2] disabled:opacity-60 text-xs font-extrabold uppercase tracking-wider rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C]"
                    >
                      {isLoggingOut ? (
                        <Loader2
                          className="w-3.5 h-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  aria-busy={isSubmitting}
                  className={cn(
                    'mt-5 space-y-4',
                    errorShakeKey > 0 && 'tls-shake-error',
                  )}
                  key={`form-shake-${errorShakeKey > 0 ? errorShakeKey : 0}`}
                >
                  {authError && (
                    <div
                      role="alert"
                      className="border border-[#B91C1C]/30 border-l-4 border-l-[#B91C1C] bg-[#FEF2F2] p-3.5 flex items-start gap-2.5 rounded-xl"
                    >
                      <AlertCircle
                        className="w-4 h-4 shrink-0 mt-0.5 text-[#B91C1C]"
                        aria-hidden="true"
                      />
                      <p className="text-xs sm:text-sm font-medium text-[#7F1D1D] leading-relaxed">
                        {authError}
                      </p>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="tls-login-username"
                      className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C]"
                    >
                      Nama Pengguna
                    </label>
                    <input
                      ref={usernameInputRef}
                      id="tls-login-username"
                      name="username"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      enterKeyHint="next"
                      required
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        clearFieldError('username');
                      }}
                      aria-invalid={Boolean(fieldErrors.username)}
                      aria-describedby={
                        fieldErrors.username
                          ? 'tls-login-username-error'
                          : undefined
                      }
                      placeholder="Masukkan nama pengguna pengelola web"
                      className={cn(
                        'w-full min-h-[44px] px-3.5 py-2 text-base bg-[#FFFFFF] text-[#0A0A0C] border rounded-xl placeholder:text-[#5C5C66]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D2BFF]',
                        fieldErrors.username
                          ? 'border-[#B91C1C]'
                          : 'border-[#D1D1D9]',
                      )}
                    />
                    {fieldErrors.username && (
                      <p
                        id="tls-login-username-error"
                        className="text-xs font-medium text-[#991B1B]"
                      >
                        {fieldErrors.username}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="tls-login-password"
                      className="block text-xs font-extrabold uppercase tracking-wider text-[#0A0A0C]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        ref={passwordInputRef}
                        id="tls-login-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        enterKeyHint="done"
                        required
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          clearFieldError('password');
                        }}
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby={
                          fieldErrors.password
                            ? 'tls-login-password-error'
                            : undefined
                        }
                        placeholder="Masukkan password"
                        className={cn(
                          'w-full min-h-[44px] pl-3.5 pr-12 py-2 text-base bg-[#FFFFFF] text-[#0A0A0C] border rounded-xl placeholder:text-[#5C5C66]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D2BFF]',
                          fieldErrors.password
                            ? 'border-[#B91C1C]'
                            : 'border-[#D1D1D9]',
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? 'Sembunyikan password'
                            : 'Tampilkan password'
                        }
                        aria-pressed={showPassword}
                        className="tls-pressable cursor-pointer absolute inset-y-0 right-0 inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-[#5C5C66] hover:text-[#5D2BFF] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#5D2BFF]"
                      >
                        <IconSwap
                          swapped={showPassword}
                          primary={<Eye className="w-4 h-4" />}
                          secondary={<EyeOff className="w-4 h-4" />}
                        />
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p
                        id="tls-login-password-error"
                        className="text-xs font-medium text-[#991B1B]"
                      >
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={cn(
                      'tls-pressable cursor-pointer w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] bg-[#0A0A0C] hover:bg-[#5D2BFF] disabled:opacity-75 disabled:cursor-not-allowed text-[#FFFFFF] text-xs font-black uppercase tracking-wider rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D2BFF]',
                      isSubmitting && 'tls-organic-shimmer',
                    )}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2
                          className="w-4 h-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Memverifikasi Akun...</span>
                      </>
                    ) : (
                      <span>Login</span>
                    )}
                  </button>
                </form>
              )}

              <div className="mt-5 pt-4 border-t border-[#E6E6EA] flex items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5C5C66]">
                  {isRestMode ? 'Akun Internal Pengelola Web' : 'Mode Simulasi Demo'}
                </span>
                <Link
                  to={ROUTES.HOME}
                  className="cursor-pointer inline-flex items-center px-3.5 py-2 min-h-[44px] border border-[#E6E6EA] hover:border-[#5D2BFF] text-[#5D2BFF] text-xs font-extrabold uppercase tracking-wider transition-colors rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D2BFF]"
                >
                  Homepage
                </Link>
              </div>
            </section>
          </div>
        </main>

        <footer className="relative z-10 border-t border-white/10 bg-[#0A0A0C] py-4 px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] text-center text-xs text-[#A1A1AA]">
          <p className="font-extrabold uppercase tracking-wider text-[#EEFF73]">
            Official Student Journalism Media.
          </p>
          <p className="mt-1 text-white/75">
            &copy; 2026 Youth Broadcasting Corporation (YBC) — Portal Redaksi Sekolah
          </p>
        </footer>
      </div>
    </PageTransition>
  );
}
