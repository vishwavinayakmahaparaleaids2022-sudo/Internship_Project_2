'use client';

import { useState } from 'react';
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
  Sparkles,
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

  const isRoadmapActive = ROADMAP_NAV.some((item) => pathname === item.href);

  return (
    <div className="min-h-screen bg-[#F7F6F0] text-[#333831] flex flex-col font-sans selection:bg-[#E8EDE4] selection:text-[#333831]">
      {/* Top Refined Horizontal Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#F7F6F0]/90 backdrop-blur-md border-b border-[#E2DDD2] transition-colors duration-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Identity */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7E8F6A] rounded-lg"
            >
              <div className="w-8 h-8 rounded-lg bg-[#333831] flex items-center justify-center text-white font-serif font-bold text-sm tracking-tight shadow-sm group-hover:bg-[#526044] transition-colors">
                D
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold tracking-tight text-[#333831] group-hover:text-[#526044] transition-colors">
                  Decathlon <span className="font-normal text-[#787D74]">Atelier</span>
                </span>
                <span className="text-[10px] tracking-wider uppercase text-[#787D74] font-medium">
                  Retail Intelligence
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Primary Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-[#EAE6DC]/60 p-1 rounded-xl border border-[#E2DDD2]/80">
            {PRIMARY_NAV.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-white text-[#333831] shadow-[0_1px_3px_rgba(51,56,49,0.06)] border border-[#E2DDD2]/90 font-semibold'
                      : 'text-[#656A61] hover:text-[#333831] hover:bg-white/40'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#7E8F6A]' : 'text-[#8A8F85]'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* Operations Dropdown (Roadmap) */}
            <div className="relative">
              <button
                onClick={() => setOperationsOpen(!operationsOpen)}
                onBlur={() => setTimeout(() => setOperationsOpen(false), 200)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                  isRoadmapActive
                    ? 'bg-white text-[#333831] shadow-[0_1px_3px_rgba(51,56,49,0.06)] border border-[#E2DDD2]/90'
                    : 'text-[#656A61] hover:text-[#333831] hover:bg-white/40'
                }`}
                aria-expanded={operationsOpen}
              >
                <span>Roadmap</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${operationsOpen ? 'rotate-180' : ''}`} />
              </button>

              {operationsOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-[#E2DDD2] rounded-xl shadow-[0_10px_25px_-5px_rgba(51,56,49,0.1)] p-1.5 z-40 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-[#8A8F85] font-semibold border-b border-[#EAE6DC]">
                    Planned Modules
                  </div>
                  {ROADMAP_NAV.map((sub) => {
                    const isSubActive = pathname === sub.href;
                    const SubIcon = sub.icon;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                          isSubActive
                            ? 'bg-[#E8EDE4] text-[#333831] font-semibold'
                            : 'text-[#656A61] hover:text-[#333831] hover:bg-[#F7F6F0]'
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

          {/* Right Contextual Indicators */}
          <div className="hidden sm:flex items-center gap-3">
            {/* Period Badge */}
            <div className="flex items-center gap-1.5 px-3 py-1 bg-white border border-[#E2DDD2] rounded-full text-[11px] text-[#656A61] shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7E8F6A]" />
              <span>Jan 1 – Aug 31, 2026</span>
            </div>

            {/* Currency Chip */}
            <div className="px-2.5 py-1 bg-[#E8EDE4]/80 border border-[#CAD8C5] rounded-full text-[11px] font-medium text-[#526044]">
              INR (₹)
            </div>

            {/* System Live Pill */}
            <div className="flex items-center gap-1.5 text-[11px] text-[#787D74] font-medium pl-1">
              <span className="w-2 h-2 rounded-full bg-[#7E8F6A] animate-pulse" />
              <span>Live SQLite</span>
            </div>
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-[#333831] bg-white border border-[#E2DDD2] hover:bg-[#E8EDE4] transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E2DDD2] bg-[#F7F6F0] px-4 pt-3 pb-5 space-y-2 animate-in slide-in-from-top-2 duration-150">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A8F85] px-2 pt-1 pb-1">
              Main Workspaces
            </div>
            {PRIMARY_NAV.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-white text-[#333831] border border-[#E2DDD2] shadow-2xs font-semibold'
                      : 'text-[#656A61] hover:text-[#333831] hover:bg-white/50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#7E8F6A]' : 'text-[#8A8F85]'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A8F85] px-2 pt-3 pb-1 border-t border-[#E2DDD2]/60">
              Planned Modules
            </div>
            {ROADMAP_NAV.map((sub) => {
              const isSubActive = pathname === sub.href;
              const SubIcon = sub.icon;
              return (
                <Link
                  key={sub.href}
                  href={sub.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isSubActive
                      ? 'bg-white text-[#333831] border border-[#E2DDD2] font-semibold'
                      : 'text-[#656A61] hover:text-[#333831] hover:bg-white/50'
                  }`}
                >
                  <SubIcon className="w-4 h-4 text-[#8A8F85]" />
                  <span>{sub.label}</span>
                </Link>
              );
            })}

            <div className="pt-3 border-t border-[#E2DDD2] flex items-center justify-between text-xs text-[#787D74] px-2">
              <span>Decathlon India Analytics</span>
              <span className="font-medium text-[#526044]">750 SKUs • 750 Orders</span>
            </div>
          </div>
        )}
      </header>

      {/* Main Page Canvas with Centered Editorial Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 lg:py-10">
        {children}
      </main>

      {/* Subtle Refined Footer */}
      <footer className="border-t border-[#E2DDD2] bg-[#FAF9F5] py-6 text-center text-xs text-[#787D74]">
        <div className="max-w-[1440px] mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 Decathlon Sports India — Retail Analytics & Operations Atelier</p>
          <div className="flex items-center gap-4 text-[11px]">
            <span>Deterministic SCM Rules</span>
            <span>•</span>
            <span>Pareto ABC Classification</span>
            <span>•</span>
            <span className="text-[#526044] font-medium">SQLite Verified Truth</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
