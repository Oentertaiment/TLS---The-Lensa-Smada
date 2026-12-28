import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpenText,
  FileText,
  Film,
  Image as ImageIcon,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Shield,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROUTES } from '../../data/navigation';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import type { AuthAccessLevel } from '../../types/editorial';
import { cn } from '../../utils/cn';
import {
  computePointerVelocity,
  projectMomentum,
  rubberband,
  type PointerSample,
} from '../../utils/motion';
import { TlsLogo } from '../brand/TlsLogo';
import { IconSwap } from '../motion/IconSwap';

const LG_BREAKPOINT_QUERY = '(min-width: 1024px)';
const DRAG_HYSTERESIS_PX = 10;

interface CmsNavItem {
  label: string;
  path: string;
  exact?: boolean;
  icon: typeof LayoutDashboard;
  allowedLevels: readonly AuthAccessLevel[];
}

const CMS_NAV_ITEMS: readonly CmsNavItem[] = [
  {
    label: 'Ringkasan',
    path: ROUTES.REDAKSI,
    exact: true,
    icon: LayoutDashboard,
    allowedLevels: ['SUPER_ADMIN', 'EDITOR', 'CONTRIBUTOR'],
  },
  {
    label: 'Artikel',
    path: ROUTES.REDAKSI_ARTIKEL,
    icon: FileText,
    allowedLevels: ['SUPER_ADMIN', 'EDITOR', 'CONTRIBUTOR'],
  },
  {
    label: 'Pustaka Media',
    path: ROUTES.REDAKSI_MEDIA,
    icon: ImageIcon,
    allowedLevels: ['SUPER_ADMIN', 'EDITOR', 'CONTRIBUTOR'],
  },
  {
    label: 'Multimedia',
    path: ROUTES.REDAKSI_MULTIMEDIA,
    icon: Film,
    allowedLevels: ['SUPER_ADMIN', 'EDITOR', 'CONTRIBUTOR'],
  },
  {
    label: 'Tim Jurnalis',
    path: ROUTES.REDAKSI_TIM,
    icon: Users,
    allowedLevels: ['SUPER_ADMIN', 'EDITOR'],
  },
  {
    label: 'Kotak Masuk',
    path: ROUTES.REDAKSI_PESAN,
    icon: Inbox,
    allowedLevels: ['SUPER_ADMIN', 'EDITOR'],
  },
  {
    label: 'Halaman Situs',
    path: ROUTES.REDAKSI_HALAMAN,
    icon: BookOpenText,
    allowedLevels: ['SUPER_ADMIN', 'EDITOR'],
  },
  {
    label: 'Akun Pengelola',
    path: ROUTES.REDAKSI_PENGGUNA,
    icon: Shield,
    allowedLevels: ['SUPER_ADMIN'],
  },
  {
    label: 'Keamanan Akun',
    path: ROUTES.REDAKSI_AKUN,
    icon: KeyRound,
    allowedLevels: ['SUPER_ADMIN', 'EDITOR', 'CONTRIBUTOR'],
  },
];

const ACCESS_BADGE_LABELS: Record<AuthAccessLevel, string> = {
  SUPER_ADMIN: 'Super Admin',
  EDITOR: 'Editor',
  CONTRIBUTOR: 'Kontributor',
};

function formatRoleBadge(role: string): string {
  return role === 'Pemimpin Ekskul Jurnalistik' ? 'Pengelola Web' : role;
}

export function CmsLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const { showToast } = useToast();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const drawerAnimRef = useRef<Animation | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    committed: boolean;
    pointerId: number;
    startY: number;
    currentDy: number;
    drawerHeight: number;
    startedOnHandle: boolean;
    samples: PointerSample[];
  } | null>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileMenuOpen(false);
        window.requestAnimationFrame(() => {
          mobileMenuBtnRef.current?.focus();
        });
      }
    };

    const mediaQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia(LG_BREAKPOINT_QUERY)
        : null;

    const handleBreakpointChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    if (mediaQuery) {
      if (mediaQuery.matches) {
        setMobileMenuOpen(false);
      }
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleBreakpointChange);
      } else {
        mediaQuery.addListener(handleBreakpointChange);
      }
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === 'function') {
          mediaQuery.removeEventListener('change', handleBreakpointChange);
        } else {
          mediaQuery.removeListener(handleBreakpointChange);
        }
      }
    };
  }, [mobileMenuOpen]);

  const visibleNavItems = CMS_NAV_ITEMS.filter(
    (item) => user && item.allowedLevels.includes(user.accessLevel),
  );

  const handleDrawerPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!mobileMenuOpen || event.button !== 0 || !drawerRef.current) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('a, button, input, select, textarea, label')) {
      return;
    }

    const drawer = drawerRef.current;
    const startedOnHandle = Boolean(target?.closest('[data-drawer-handle="true"]'));

    drawerAnimRef.current?.cancel();
    drawerAnimRef.current = null;

    dragStateRef.current = {
      active: true,
      committed: false,
      pointerId: event.pointerId,
      startY: event.clientY,
      currentDy: 0,
      drawerHeight: Math.max(180, drawer.offsetHeight),
      startedOnHandle,
      samples: [{ x: event.clientX, y: event.clientY, t: performance.now() }],
    };

    try {
      drawer.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
  };

  const handleDrawerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const drawer = drawerRef.current;
    if (!drag || !drag.active || !drawer || event.pointerId !== drag.pointerId) {
      return;
    }

    const dy = event.clientY - drag.startY;
    if (!drag.committed) {
      if (Math.abs(dy) < DRAG_HYSTERESIS_PX) {
        return;
      }
      // Allow normal inner scrolling when dragging on content (not handle) and not at scroll edge
      if (!drag.startedOnHandle) {
        const atBottom =
          drawer.scrollTop + drawer.clientHeight >= drawer.scrollHeight - 2;
        const atTop = drawer.scrollTop <= 2;
        if ((dy < 0 && !atBottom) || (dy > 0 && !atTop)) {
          dragStateRef.current = null;
          return;
        }
      }
      drag.committed = true;
      drawer.style.transition = 'none';
      if (backdropRef.current) {
        backdropRef.current.style.transition = 'none';
      }
    }

    const visualY = dy < 0 ? dy : rubberband(dy, 120, 0.45);
    drag.currentDy = visualY;
    drag.samples.push({ x: event.clientX, y: event.clientY, t: performance.now() });
    if (drag.samples.length > 5) {
      drag.samples.shift();
    }

    drawer.style.transform = `translate3d(0, ${visualY}px, 0)`;

    if (backdropRef.current) {
      const progress =
        visualY < 0 ? Math.min(1, Math.abs(visualY) / drag.drawerHeight) : 0;
      backdropRef.current.style.opacity = String(Math.max(0, 1 - progress * 0.9));
    }
  };

  const finishDrawerDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const drawer = drawerRef.current;
    const backdrop = backdropRef.current;
    if (!drag || !drag.active || event.pointerId !== drag.pointerId) {
      return;
    }
    dragStateRef.current = null;

    try {
      if (drawer?.hasPointerCapture(event.pointerId)) {
        drawer.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore
    }

    if (!drawer || !drag.committed) {
      return;
    }

    const { vy } = computePointerVelocity(drag.samples);
    const projected = drag.currentDy + projectMomentum(vy, 0.998);
    const shouldClose =
      drag.currentDy < -64 ||
      vy < -450 ||
      (drag.currentDy < -20 && projected < -110);

    if (shouldClose) {
      drawer.style.transform = '';
      drawer.style.transition = '';
      if (backdrop) {
        backdrop.style.opacity = '';
        backdrop.style.transition = '';
      }
      setMobileMenuOpen(false);
      window.requestAnimationFrame(() => {
        mobileMenuBtnRef.current?.focus();
      });
      return;
    }

    if (prefersReducedMotion || typeof drawer.animate !== 'function') {
      drawer.style.transform = '';
      drawer.style.transition = '';
      if (backdrop) {
        backdrop.style.opacity = '';
        backdrop.style.transition = '';
      }
      return;
    }

    const startY = drag.currentDy;
    const startBackdropOpacity = backdrop?.style.opacity
      ? Number(backdrop.style.opacity)
      : 1;
    drawer.style.transform = '';
    drawer.style.transition = '';
    if (backdrop) {
      backdrop.style.opacity = '';
      backdrop.style.transition = '';
      backdrop.animate(
        [{ opacity: startBackdropOpacity }, { opacity: 1 }],
        {
          duration: 240,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        },
      );
    }
    const anim = drawer.animate(
      [
        { transform: `translate3d(0, ${startY}px, 0)` },
        { transform: 'translate3d(0, 0, 0)' },
      ],
      {
        duration: 260,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    );
    drawerAnimRef.current = anim;
    anim.onfinish = () => {
      if (drawerAnimRef.current === anim) {
        drawerAnimRef.current = null;
      }
    };
  };

  const handleLogout = async () => {
    await logout();
    showToast({
      tone: 'info',
      title: 'Keluar dari Ruang Web',
      description: 'Sesi Anda telah dicabut dengan aman.',
    });
    navigate(ROUTES.LOGIN, { replace: true });
  };

  const renderNavLinks = (options?: {
    onNavigate?: () => void;
    staggered?: boolean;
  }) => (
    <nav aria-label="Navigasi Ruang Web" className="space-y-1">
      {visibleNavItems.map((item, index) => {
        const Icon = item.icon;
        const itemStyle = options?.staggered
          ? ({ '--cms-item-delay': `${Math.min(index + 1, 10) * 26}ms` } as CSSProperties)
          : undefined;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.exact}
            onClick={options?.onNavigate}
            style={itemStyle}
            className={({ isActive }) =>
              cn(
                'tls-pressable flex items-center gap-2.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-extrabold uppercase tracking-wider transition-colors',
                options?.staggered && 'tls-cms-drawer-item',
                isActive
                  ? 'bg-[#0A0A0C] text-[#EEFF73] dark:bg-[#EEFF73] dark:text-[#0A0A0C]'
                  : 'text-[#5C5C66] dark:text-[#A1A1AA] hover:bg-[#F4F4F6] dark:hover:bg-[#1C1C22] hover:text-[#0A0A0C] dark:hover:text-[#FFFFFF]',
              )
            }
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7FA] dark:bg-[#0A0A0C] text-[#0A0A0C] dark:text-[#FFFFFF]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0A0A0C] text-[#FFFFFF] border-b border-white/10">
        <div className="h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={mobileMenuBtnRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Tutup menu CMS' : 'Buka menu CMS'}
              aria-expanded={mobileMenuOpen}
              aria-controls="cms-mobile-drawer"
              className="tls-pressable lg:hidden cursor-pointer inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/20 text-[#EEFF73] hover:bg-white/10 hover:border-[#EEFF73]/60 transition-colors"
            >
              <IconSwap
                swapped={mobileMenuOpen}
                primary={<Menu className="w-5 h-5" />}
                secondary={<X className="w-5 h-5" />}
                className="w-5 h-5"
              />
            </button>

            <Link
              to={ROUTES.REDAKSI}
              className="inline-flex items-center gap-2.5 min-w-0"
            >
              <TlsLogo variant="dark" size="sm" />
              <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-[#5D2BFF] text-[10px] font-black uppercase tracking-widest text-[#FFFFFF]">
                Ruang Web
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={ROUTES.HOME}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-full border border-white/20 text-[11px] font-bold uppercase tracking-wider text-white/90 hover:border-[#EEFF73] hover:text-[#EEFF73] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Portal Publik</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'
              }
              className="cursor-pointer inline-flex items-center justify-center w-9 h-9 rounded-full border border-white/20 text-[#EEFF73] hover:bg-white/10"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[38px] rounded-full border border-white/25 text-[11px] font-extrabold uppercase tracking-wider text-[#FFFFFF] hover:bg-[#EEFF73] hover:text-[#0A0A0C] hover:border-[#EEFF73] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Overlay Drawer */}
      <div
        ref={backdropRef}
        data-open={mobileMenuOpen ? 'true' : 'false'}
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
        className="tls-cms-drawer-backdrop lg:hidden fixed inset-0 top-16 z-30 bg-black/50 backdrop-blur-[3px]"
      />
      <div
        ref={drawerRef}
        id="cms-mobile-drawer"
        data-open={mobileMenuOpen ? 'true' : 'false'}
        aria-hidden={!mobileMenuOpen}
        onPointerDown={handleDrawerPointerDown}
        onPointerMove={handleDrawerPointerMove}
        onPointerUp={finishDrawerDrag}
        onPointerCancel={finishDrawerDrag}
        className="tls-cms-drawer-panel lg:hidden fixed inset-x-0 top-16 z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-y-contain border-b border-[#E6E6EA] dark:border-[#27272E] bg-[#FFFFFF]/95 dark:bg-[#141418]/95 backdrop-blur-md shadow-2xl"
      >
        <div className="p-4 space-y-4">
          {user && (
            <div
              style={{ '--cms-item-delay': '0ms' } as CSSProperties}
              className="tls-cms-drawer-item p-3 rounded-xl bg-[#F4F4F6] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E] text-xs space-y-0.5"
            >
              <p className="font-black text-[#0A0A0C] dark:text-[#FFFFFF]">
                {user.displayName}
              </p>
              <p className="text-[#5D2BFF] dark:text-[#EEFF73] font-bold">
                {formatRoleBadge(user.editorialRole)} • {ACCESS_BADGE_LABELS[user.accessLevel]}
              </p>
            </div>
          )}
          {renderNavLinks({
            onNavigate: () => setMobileMenuOpen(false),
            staggered: true,
          })}
          <div
            data-drawer-handle="true"
            className="pt-2 pb-1 flex justify-center touch-none cursor-grab active:cursor-grabbing"
            aria-hidden="true"
          >
            <span className="h-1.5 w-12 rounded-full bg-[#0A0A0C]/20 dark:bg-white/30" />
          </div>
        </div>
        <div className="h-[2px] w-full tls-accent-rule" aria-hidden="true" />
      </div>

      {/* Main Content Shell */}
      <div className="flex-1 flex min-w-0">
        <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-[#E6E6EA] dark:border-[#27272E] bg-[#FFFFFF] dark:bg-[#141418] p-4 gap-5">
          {user && (
            <div className="p-3.5 rounded-2xl bg-[#F4F4F6] dark:bg-[#0A0A0C] border border-[#E6E6EA] dark:border-[#27272E] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#5D2BFF] text-[#FFFFFF] dark:bg-[#EEFF73] dark:text-[#0A0A0C] text-[10px] font-black uppercase tracking-wider">
                  {ACCESS_BADGE_LABELS[user.accessLevel]}
                </span>
                <span className="font-mono text-[11px] text-[#5C5C66] dark:text-[#A1A1AA]">
                  @{user.username}
                </span>
              </div>
              <p className="text-sm font-black text-[#0A0A0C] dark:text-[#FFFFFF] truncate">
                {user.displayName}
              </p>
              <p className="text-xs font-semibold text-[#5C5C66] dark:text-[#A1A1AA]">
                {formatRoleBadge(user.editorialRole)}
              </p>
            </div>
          )}

          <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>

          <div className="pt-3 border-t border-[#E6E6EA] dark:border-[#27272E] text-[11px] text-[#5C5C66] dark:text-[#A1A1AA]">
            THE LENSA SMADA (TLS) CMS
          </div>
        </aside>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
