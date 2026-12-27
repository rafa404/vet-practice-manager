import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { ActivitySquare, FileText, Home, Package, PawPrint, Users, WalletCards, X } from 'lucide-react';
import { TopNavbar } from './TopNavbar';
import { ModuleSidebar } from './ModuleSidebar';
import { getStoredUser, canNavigate } from '../auth';
import { Link, useLocation } from 'react-router-dom';

const bottomNav = [
  { label: 'Home', path: '/dashboard', icon: Home, module: 'dashboard' },
  { label: 'Customers', path: '/customers', icon: Users, module: 'customers' },
  { label: 'Patients', path: '/patients', icon: PawPrint, module: 'patients' },
  { label: 'Rx', path: '/prescriptions', icon: FileText, module: 'prescriptions' },
  { label: 'Workflow', path: '/workflow', icon: ActivitySquare, module: 'appointments' },
  { label: 'Invoices', path: '/invoices', icon: WalletCards, module: 'invoices' },
  { label: 'Products', path: '/products', icon: Package, module: 'products' },
];

export function AppShell() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const user = getStoredUser();
  const location = useLocation();
  const visibleBottomNav = bottomNav.filter((item) => canNavigate(user?.role, item.module)).slice(0, 5);
  const isFormOrPrint = location.pathname.includes('/new') || location.pathname.includes('/edit') || location.pathname.includes('/print');

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-gray-50 text-gray-900 print:h-auto print:overflow-visible print:bg-white">
      <TopNavbar onMenuClick={() => setIsMobileSidebarOpen(true)} />
      <div className="flex flex-1 overflow-hidden">
        <div className="app-chrome hidden w-64 flex-col border-r border-gray-200 bg-white print:hidden lg:flex">
          <ModuleSidebar />
        </div>
        <main className={`min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 print:overflow-visible print:bg-white print:pb-0 ${isFormOrPrint ? 'pb-0' : 'pb-20 lg:pb-0'}`}>
          <Outlet />
        </main>
      </div>

      {/* Mobile Sidebar Backdrop & Drawer Overlay */}
      {isMobileSidebarOpen && (
        <div role="dialog" aria-label="Navigation" aria-modal="true" onKeyDown={e => {if (e.key === "Escape") setIsMobileSidebarOpen(false)}} className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-gray-600/50 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <div className="relative flex w-full max-w-xs flex-1 flex-col bg-white shadow-xl transition duration-300 ease-in-out">
            <div className="flex h-16 items-center justify-between border-b border-gray-200 bg-navy-900 px-4">
              <span className="text-lg font-bold tracking-tight text-white">Menu Navigation</span>
              <button
                onClick={() => setIsMobileSidebarOpen(false)}
                className="rounded-md p-1 text-gray-300 hover:text-white focus:outline-none"
              >
                <span className="sr-only">Close sidebar</span>
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <ModuleSidebar onItemClick={() => setIsMobileSidebarOpen(false)} />
            </div>
          </div>
        </div>
      )}

      {!isFormOrPrint && (
        <nav className="app-chrome fixed bottom-0 left-0 right-0 z-30 grid border-t border-gray-200 bg-white print:hidden lg:hidden" style={{ gridTemplateColumns: `repeat(${visibleBottomNav.length}, minmax(0, 1fr))` }}>
          {visibleBottomNav.map((item) => {
            const active = location.pathname.startsWith(item.path);
            return (
              <Link key={item.path} to={item.path} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${active ? 'text-brand-blue' : 'text-gray-500'}`}>
                <item.icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
