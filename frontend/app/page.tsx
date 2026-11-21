'use client';

import {
  IndianRupee,
  ShoppingCart,
  Package,
  TrendingUp,
  CheckCircle,
  RotateCcw,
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
import KPICard from '@/components/dashboard/KPICard';
import SalesTrendChart from '@/components/dashboard/SalesTrendChart';
import CategoryPerformance from '@/components/dashboard/CategoryPerformance';
import TopProductsTable from '@/components/dashboard/TopProductsTable';
import InventoryHealth from '@/components/dashboard/InventoryHealth';
import ShippingPerformance from '@/components/dashboard/ShippingPerformance';
import ReturnsSummary from '@/components/dashboard/ReturnsSummary';
import { KPICardSkeleton } from '@/components/ui/LoadingSkeleton';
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
    : `API v${health.data?.version ?? ''}`;

  return (
    <>
      {/* Header */}
      <PageHeader
        title="Executive Dashboard"
        description="Real-time overview from the Sports Retail Analytics database — Decathlon Sports India."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      {/* KPI Cards */}
      <section className="mb-8">
        {overview.loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <KPICardSkeleton key={i} />
            ))}
          </div>
        ) : overview.error ? (
          <ErrorState message={overview.error} onRetry={overview.refetch} />
        ) : overview.data ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <KPICard
              label="Total Revenue"
              value={formatCurrency(overview.data.total_gross_sales)}
              icon={IndianRupee}
              context={`${overview.data.currency} Gross Sales`}
              iconColor="text-emerald-400"
            />
            <KPICard
              label="Total Orders"
              value={formatNumber(overview.data.total_orders)}
              icon={ShoppingCart}
              context={`${formatNumber(overview.data.total_customers)} customers`}
              iconColor="text-blue-400"
            />
            <KPICard
              label="Units Sold"
              value={formatNumber(overview.data.total_units_sold)}
              icon={Package}
              context={`${formatNumber(overview.data.total_products)} SKUs`}
              iconColor="text-indigo-400"
            />
            <KPICard
              label="Avg. Order Value"
              value={formatCurrency(overview.data.average_order_value)}
              icon={TrendingUp}
              context="Per order"
              iconColor="text-violet-400"
            />
            <KPICard
              label="Delivery Rate"
              value={formatPercent(overview.data.delivery_rate)}
              icon={CheckCircle}
              context={`${formatNumber(overview.data.delivered_orders)} delivered`}
              iconColor="text-emerald-400"
            />
            <KPICard
              label="Return Rate"
              value={formatPercent(overview.data.return_rate)}
              icon={RotateCcw}
              context={`${formatNumber(overview.data.returned_orders)} returned`}
              iconColor="text-amber-400"
            />
          </div>
        ) : null}
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <SalesTrendChart />
        <CategoryPerformance />
      </section>

      {/* Top Products */}
      <section className="mb-6">
        <TopProductsTable />
      </section>

      {/* Operations Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <InventoryHealth />
        <ShippingPerformance />
        <ReturnsSummary />
      </section>
    </>
  );
}
