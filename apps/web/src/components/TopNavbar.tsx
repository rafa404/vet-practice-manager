import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ActivitySquare,
  ChevronDown,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  Package,
  PawPrint,
  Settings,
  Shield,
  SlidersHorizontal,
  Users,
  WalletCards,
} from 'lucide-react';
import api from '../api';
import { canNavigate, getStoredUser } from '../auth';
import { useLanguage } from '../context/useLanguage';

interface TopNavbarProps {
  onMenuClick?: () => void;
}

const topMenu = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, module: 'dashboard' },
  { name: 'Customers', path: '/customers', icon: Users, module: 'customers' },
  { name: 'Patients', path: '/patients', icon: PawPrint, module: 'patients' },
  { name: 'Records', path: '/medical-records', icon: ClipboardList, module: 'medical-records' },
  { name: 'Prescriptions', path: '/prescriptions', icon: FileText, module: 'prescriptions' },
  { name: 'Workflow', path: '/workflow/scheduling', icon: ActivitySquare, module: 'appointments' },
  { name: 'Products', path: '/products', icon: Package, module: 'products' },
  { name: 'Invoices', path: '/invoices', icon: WalletCards, module: 'invoices' },
  { name: 'Roles', path: '/users-roles', icon: Shield, module: 'users' },
];

const moreMenu = [
  { name: 'Master Data', path: '/settings/master-data', icon: SlidersHorizontal, module: 'master-data' },
  { name: 'Settings', path: '/settings', icon: Settings, module: 'settings' },
];

export function TopNavbar({ onMenuClick }: TopNavbarProps) {
  const location = useLocation();
  const user = getStoredUser();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const { t, language, setLanguage } = useLanguage();
  const visibleMenu = topMenu
    .filter((item) => canNavigate(user?.role, item.module))
    .map((item) => ({
      ...item,
      name: t(item.name),
    }));
  const visibleMoreMenu = moreMenu
    .filter((item) => canNavigate(user?.role, item.module))
    .map((item) => ({
      ...item,
      name: t(item.name),
    }));
  const roleLabel = user?.role ?? 'Viewer';
  const displayName = user?.name ?? 'Local user';

  useEffect(() => {
    const closeMenus = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!profileRef.current?.contains(target)) setIsProfileOpen(false);
      if (!moreRef.current?.contains(target)) setIsMoreOpen(false);
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProfileOpen(false);
        setIsMoreOpen(false);
      }
    };

    document.addEventListener('mousedown', closeMenus);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeMenus);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const logout = async () => {
    try {
      await api.post('/auth/logout', undefined, { timeout: 3000 });
    } catch {
      // Also clear the local session if the demo server has stopped.
    } finally {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      window.location.replace('/login');
    }
  };

  const isActivePath = (path: string) => {
    if (path === '/settings') {
      return location.pathname === '/settings';
    }
    if (path === '/workflow/scheduling') {
      return location.pathname.startsWith('/workflow');
    }
    return location.pathname.startsWith(path);
  };

  return (
    <header className="app-chrome z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-navy-800 bg-navy-900 px-3 shadow-sm print:hidden sm:px-4 lg:px-5">
      <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-md p-2 text-gray-300 hover:bg-navy-800 hover:text-white lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link to="/" className="flex min-w-0 items-center gap-2 whitespace-nowrap">
          <span className="text-base font-bold tracking-tight text-white sm:text-lg">
            {t('clinicName')} <span className="text-brand-green">DBMS</span>
          </span>
        </Link>
      </div>

      <nav className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 xl:flex">
        {visibleMenu.map((item) => {
          const isActive = isActivePath(item.path);
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors 2xl:px-3 2xl:text-sm ${
                isActive
                  ? 'bg-navy-800 text-white'
                  : 'text-gray-300 hover:bg-navy-800 hover:text-white'
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.name}
            </Link>
          );
        })}

        {visibleMoreMenu.length > 0 ? (
          <div ref={moreRef} className="relative">
            <button
              type="button"
              onClick={() => setIsMoreOpen((value) => !value)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors 2xl:px-3 2xl:text-sm ${
                visibleMoreMenu.some((item) => isActivePath(item.path))
                  ? 'bg-navy-800 text-white'
                  : 'text-gray-300 hover:bg-navy-800 hover:text-white'
              }`}
              aria-expanded={isMoreOpen}
              aria-haspopup="menu"
            >
              <MoreHorizontal className="h-4 w-4 shrink-0" />
              {t('more')}
              <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isMoreOpen ? 'rotate-180' : ''}`} />
            </button>

            {isMoreOpen ? (
              <div className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-xl" role="menu">
                {visibleMoreMenu.map((item) => {
                  const isActive = isActivePath(item.path);
                  return (
                    <Link
                      key={item.name}
                      to={item.path}
                      onClick={() => setIsMoreOpen(false)}
                      className={`flex items-center gap-2 px-3 py-2 text-sm font-semibold ${
                        isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                      }`}
                      role="menuitem"
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}
      </nav>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
          className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs font-bold text-white transition-colors hover:bg-white/10 hover:text-brand-green"
          type="button"
          aria-label={t('languageToggle')}
        >
          {language === 'en' ? 'EN' : 'BN'}
        </button>

        <div ref={profileRef} className="relative flex shrink-0 items-center">
          <button
            onClick={() => setIsProfileOpen((value) => !value)}
            className="flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-1.5 py-1 text-sm font-semibold text-white transition-colors hover:bg-white/10 sm:rounded-lg sm:px-2.5"
            type="button"
            aria-label="Account menu"
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-green text-xs font-bold text-navy-950">
              {displayName.split(' ').map(word => word[0]).join('').slice(0,2)}
            </span>
            <span className="hidden text-sm sm:inline">{roleLabel === 'Admin' ? t('admin') : roleLabel}</span>
            <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-gray-300 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
          </button>

          {isProfileOpen ? (
            <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl" role="menu">
              <div className="border-b border-gray-100 px-4 py-3">
                <p className="text-sm font-bold text-gray-900">{displayName}</p>
                <p className="mt-0.5 text-xs font-semibold text-gray-600">{roleLabel === 'Admin' ? t('admin') : roleLabel}</p>
                <p className="mt-0.5 text-xs text-gray-500">Fern Paw Demo</p>
              </div>
              <div className="py-1">
                <Link
                  to="/settings"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  role="menuitem"
                >
                  <Settings className="h-4 w-4" />
                  {t('settings')}
                </Link>
                <button
                  onClick={logout}
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm font-semibold text-red-700 hover:bg-red-50"
                  type="button"
                  role="menuitem"
                >
                  <LogOut className="h-4 w-4" />
                  {t('logout')}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
