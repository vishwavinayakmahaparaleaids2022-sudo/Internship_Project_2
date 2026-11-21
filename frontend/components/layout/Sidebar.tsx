'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  TrendingUp,
  Package,
  Users,
  Warehouse,
  Truck,
  RotateCcw,
  Brain,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const navigation: NavGroup[] = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', href: '/', icon: <LayoutDashboard className="w-4 h-4" /> },
    ],
  },
  {
    title: 'ANALYTICS',
    items: [
      { label: 'Sales', href: '/sales', icon: <TrendingUp className="w-4 h-4" /> },
      { label: 'Products', href: '/products', icon: <Package className="w-4 h-4" /> },
      { label: 'Customers', href: '/customers', icon: <Users className="w-4 h-4" /> },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      { label: 'Inventory', href: '/inventory', icon: <Warehouse className="w-4 h-4" /> },
      { label: 'Shipping', href: '/shipping', icon: <Truck className="w-4 h-4" /> },
      { label: 'Returns', href: '/returns', icon: <RotateCcw className="w-4 h-4" /> },
    ],
  },
  {
    title: 'INTELLIGENCE',
    items: [
      { label: 'Intelligence', href: '/intelligence', icon: <Brain className="w-4 h-4" /> },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
  mobileOpen?: boolean;
  onToggle: () => void;
  onCloseMobile?: () => void;
}

export default function Sidebar({
  collapsed,
  mobileOpen = false,
  onToggle,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 md:hidden backdrop-blur-sm"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-40 h-full bg-slate-900 border-r border-slate-800/80 flex flex-col transition-all duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } ${collapsed ? 'md:w-16' : 'md:w-56'} w-56`}
      >
        {/* Brand */}
        <div className="h-14 flex items-center px-4 border-b border-slate-800/80 shrink-0">
          {!collapsed && (
            <span className="text-base font-bold text-slate-100 tracking-tight whitespace-nowrap">
              Sports<span className="text-blue-400">Retail</span>
            </span>
          )}
          {collapsed && (
            <span className="text-base font-bold text-blue-400 mx-auto">SR</span>
          )}
        </div>

        {/* Nav groups */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-5">
          {navigation.map((group) => (
            <div key={group.title}>
              {!collapsed && (
                <p className="px-2 mb-2 text-[10px] font-semibold tracking-widest text-slate-500 uppercase">
                  {group.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onCloseMobile}
                        className={`flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-blue-500/10 text-blue-400'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                        } ${collapsed ? 'justify-center' : ''}`}
                        title={collapsed ? item.label : undefined}
                      >
                        {item.icon}
                        {!collapsed && <span>{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Collapse toggle (desktop only) */}
        <div className="p-2 border-t border-slate-800/80 hidden md:block">
          <button
            onClick={onToggle}
            className="w-full flex items-center justify-center py-2 text-slate-500 hover:text-slate-300 transition-colors rounded-lg hover:bg-slate-800/60"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
