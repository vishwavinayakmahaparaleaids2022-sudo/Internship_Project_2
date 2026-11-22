'use client';

import { useState, useEffect, useRef } from 'react';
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
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { label: 'Overview', href: '/', icon: LayoutDashboard },
  { label: 'Sales', href: '/sales', icon: TrendingUp },
  { label: 'Products', href: '/products', icon: Package },
  { label: 'Customers', href: '/customers', icon: Users },
  { label: 'Inventory', href: '/inventory', icon: Warehouse },
];

const ROADMAP_NAV: NavItem[] = [
  { label: 'Shipping & Logistics', href: '/shipping', icon: Truck },
  { label: 'Returns Analysis', href: '/returns', icon: RotateCcw },
  { label: 'ML Governance', href: '/intelligence', icon: Brain },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [operationsOpen, setOperationsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isRoadmapActive = ROADMAP_NAV.some((item) => pathname === item.href);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOperationsOpen(false);
      }
    }
    if (operationsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [operationsOpen]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-[#F7F6F0] text-[#333831] flex flex-col font-sans selection:bg-[#E8EDE4] selection:text-[#333831]">
      {/* ── Masthead ── */}
      <header className="sticky top-0 z-30 bg-[#FAFAF6]/95 backdrop-blur-sm">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10">
          <div className="h-14 flex items-center justify-between">
            {/* Brand */}
            <Link
              href="/"
              className="flex items-center gap-2 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7E8F6A] rounded-sm -ml-0.5"
            >
              <div className="w-7 h-7 rounded-md bg-[#333831] flex items-center justify-center text-white font-serif font-bold text-xs tracking-tight group-hover:bg-[#526044] transition-colors duration-200">
                D
              </div>
              <span className="text-[13px] font-semibold tracking-tight text-[#333831]">
                Decathlon{' '}
                <span className="font-normal text-[#787D74]">Atelier</span>
              </span>
            </Link>

            {/* Desktop Navigation — flat, integrated links */}
            <nav className="hidden md:flex items-center gap-0.5">
              {PRIMARY_NAV.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 rounded-md ${
                      isActive
                        ? 'text-[#333831]'
                        : 'text-[#787D74] hover:text-[#333831]'
                    }`}
                  >
                    {item.label}
                    {/* Active underline indicator */}
                    {isActive && (
                      <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#526044] rounded-full" />
                    )}
                  </Link>
                );
              })}

              {/* Roadmap dropdown */}
              <div className="relative ml-1" ref={dropdownRef}>
                <button
                  onClick={() => setOperationsOpen(!operationsOpen)}
                  className={`flex items-center gap-1 px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 rounded-md ${
                    isRoadmapActive
                      ? 'text-[#333831]'
                      : 'text-[#787D74] hover:text-[#333831]'
                  }`}
                  aria-expanded={operationsOpen}
                >
                  <span>Roadmap</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      operationsOpen ? 'rotate-180' : ''
                    }`}
                  />
                  {isRoadmapActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#526044] rounded-full" />
                  )}
                </button>

                {operationsOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border border-[#E2DDD2] rounded-lg shadow-lg shadow-[#33383108] p-1 z-40 animate-dropdown-in">
                    {ROADMAP_NAV.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = pathname === sub.href;
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] transition-colors duration-100 ${
                            isSubActive
                              ? 'bg-[#F7F6F0] text-[#333831] font-medium'
                              : 'text-[#656A61] hover:text-[#333831] hover:bg-[#FAF9F5]'
                          }`}
                        >
                          <SubIcon className="w-3.5 h-3.5 text-[#8A8F85]" />
                          <span>{sub.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </nav>

            {/* Right: contextual status */}
            <div className="hidden sm:flex items-center gap-4 text-xs text-[#787D74]">
              <span>FY 2024–25</span>
              <span className="text-[#526044] font-medium">INR (₹)</span>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7E8F6A] animate-pulse" />
                Live
              </span>
            </div>

            {/* Mobile toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 -mr-2 rounded-md text-[#333831] hover:bg-[#E8EDE4] transition-colors"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Thin separator */}
        <div className="h-px bg-[#E2DDD2]" />

        {/* Mobile drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-[#E2DDD2] animate-drawer-in">
            <div className="max-w-[1440px] mx-auto px-5 py-3 space-y-0.5">
              {PRIMARY_NAV.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                      isActive
                        ? 'text-[#333831] font-semibold bg-[#F7F6F0]'
                        : 'text-[#656A61] hover:text-[#333831] hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#526044]' : 'text-[#8A8F85]'}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="pt-2 mt-2 border-t border-[#EDE8DF]">
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#8A8F85]">
                  Roadmap
                </p>
                {ROADMAP_NAV.map((sub) => {
                  const SubIcon = sub.icon;
                  const isSubActive = pathname === sub.href;
                  return (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                        isSubActive
                          ? 'text-[#333831] font-semibold bg-[#F7F6F0]'
                          : 'text-[#656A61] hover:text-[#333831] hover:bg-[#FAF9F5]'
                      }`}
                    >
                      <SubIcon className="w-4 h-4 text-[#8A8F85]" />
                      <span>{sub.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ── Page canvas ── */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-5 sm:px-6 lg:px-10 py-8 md:py-10">
        {children}
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-[#E2DDD2] py-6">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#787D74]">
          <p>© 2026 Decathlon India — Retail Analytics</p>
          <div className="flex items-center gap-3 text-[11px]">
            <span>SQLite Verified</span>
            <span className="text-[#E2DDD2]">·</span>
            <span>Deterministic SCM</span>
            <span className="text-[#E2DDD2]">·</span>
            <span>Pareto ABC</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
