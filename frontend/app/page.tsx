'use client';

import {
  IndianRupee,
  ShoppingCart,
  Package,
  TrendingUp,
} from 'lucide-react';
import type { OverviewKPIs, HealthResponse } from '@/types/api';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
} from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchOverviewKPIs, fetchHealth } from '@/lib/api/analytics';
import PageHeader from '@/components/ui/PageHeader';
import SalesTrendChart from '@/components/dashboard/SalesTrendChart';
import OverviewCategoryList from '@/components/dashboard/OverviewCategoryList';
import TopProductsTable from '@/components/dashboard/TopProductsTable';
import InventoryHealth from '@/components/dashboard/InventoryHealth';
import ShippingPerformance from '@/components/dashboard/ShippingPerformance';
import ReturnsSummary from '@/components/dashboard/ReturnsSummary';
import ErrorState from '@/components/ui/ErrorState';

export default function DashboardPage() {
  const health = useApiData<HealthResponse>(fetchHealth);
  const overview = useApiData<OverviewKPIs>(fetchOverviewKPIs);

  const backendStatus = health.loading
    ? 'loading'
    : health.error
    ? 'disconnected'
    : 'connected';

  const statusLabel = health.loading
    ? 'Connecting…'
    : health.error
    ? 'Backend Offline'
    : `SQLite v${health.data?.version ?? '1.0'}`;

  return (
    <div className="space-y-10 max-w-7xl mx-auto">
      {/* ── Page heading ── */}
      <PageHeader
        title="Your business, at a glance."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      {/* ── Revenue hero + supporting metrics ── */}
      {overview.error ? (
        <ErrorState message={overview.error} onRetry={overview.refetch} />
      ) : overview.data ? (
        <section className="animate-fade-in-up">
          {/* Revenue hero */}
          <div className="mb-6">
            <p className="text-xs font-medium uppercase tracking-widest text-[#787D74] mb-1">
              Gross Revenue
            </p>
            <p className="text-4xl sm:text-5xl font-serif font-bold text-[#333831] tracking-tight tabular-nums">
              {formatCurrency(overview.data.total_gross_sales)}
            </p>
            <p className="text-sm text-[#787D74] mt-1.5">
              {overview.data.currency} invoiced · Jan–Aug 2026
            </p>
          </div>

          {/* Supporting metric strip */}
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pb-8 border-b border-[#E2DDD2]">
            <MetricInline
              icon={ShoppingCart}
              label="Orders"
              value={formatNumber(overview.data.total_orders)}
            />
            <MetricInline
              icon={Package}
              label="Units sold"
              value={formatNumber(overview.data.total_units_sold)}
            />
            <MetricInline
              icon={TrendingUp}
              label="Avg. order"
              value={formatCurrency(overview.data.average_order_value)}
            />
            <MetricInline
              icon={IndianRupee}
              label="Customers"
              value={formatNumber(overview.data.total_customers)}
            />

            {/* Operational rates — slightly separated */}
            <div className="hidden sm:block w-px h-6 bg-[#E2DDD2]" />
            <span className="text-sm text-[#333831]">
              <span className="font-semibold tabular-nums">{formatPercent(overview.data.delivery_rate)}</span>
              <span className="text-[#787D74] ml-1">delivered</span>
            </span>
            <span className="text-sm text-[#333831]">
              <span className="font-semibold tabular-nums">{formatPercent(overview.data.return_rate)}</span>
              <span className="text-[#787D74] ml-1">returned</span>
            </span>
          </div>
        </section>
      ) : (
        /* Loading skeleton */
        <section className="animate-pulse">
          <div className="h-4 w-24 bg-[#EAE6DC] rounded mb-2" />
          <div className="h-12 w-64 bg-[#E0DBCF] rounded mb-3" />
          <div className="h-4 w-40 bg-[#EAE6DC] rounded mb-6" />
          <div className="flex gap-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-5 w-24 bg-[#EAE6DC] rounded" />
            ))}
          </div>
        </section>
      )}

      {/* ── Revenue trajectory — full width, the main visualization ── */}
      <section className="animate-chart-reveal">
        <SalesTrendChart />
      </section>

      {/* ── Category contribution + top products side by side ── */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        <div className="lg:col-span-2 animate-chart-reveal">
          <OverviewCategoryList />
        </div>
        <div className="lg:col-span-3 animate-chart-reveal" style={{ animationDelay: '80ms' }}>
          <TopProductsTable />
        </div>
      </section>

      {/* ── Operations: inventory, logistics, returns ── */}
      <section>
        <h2 className="text-[15px] font-semibold text-[#333831] tracking-tight mb-5">
          Operations
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 stagger-children">
          <InventoryHealth />
          <ShippingPerformance />
          <ReturnsSummary />
        </div>
      </section>
    </div>
  );
}

/* ── Inline metric helper ── */
function MetricInline({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <span className="flex items-center gap-2 text-sm">
      <Icon className="w-3.5 h-3.5 text-[#8A8F85]" />
      <span className="text-[#333831] font-semibold tabular-nums">{value}</span>
      <span className="text-[#787D74]">{label}</span>
    </span>
  );
}
