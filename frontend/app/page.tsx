'use client';

import {
  IndianRupee,
  ShoppingCart,
  Package,
  TrendingUp,
  CheckCircle,
  RotateCcw,
  Sparkles,
  ArrowUpRight,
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
    : `SQLite Engine v${health.data?.version ?? '1.0'}`;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Editorial Header */}
      <PageHeader
        title="Executive Overview"
        description="Comprehensive omnichannel retail performance, revenue trajectories, inventory health, and operational dispatch across Decathlon Sports India."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      {/* Hero Performance Banner + Primary Metrics */}
      <section>
        {overview.loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <KPICardSkeleton key={i} />
            ))}
          </div>
        ) : overview.error ? (
          <ErrorState message={overview.error} onRetry={overview.refetch} />
        ) : overview.data ? (
          <div className="space-y-4">
            {/* Editorial Highlight Bar */}
            <div className="bg-[#E8EDE4] border border-[#CAD8C5] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-[#333831]">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-white border border-[#CAD8C5] flex items-center justify-center text-[#526044] shadow-xs shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#526044]">
                      Performance Snapshot
                    </span>
                    <span className="inline-block w-1 h-1 rounded-full bg-[#7E8F6A]"></span>
                    <span className="text-xs text-[#787D74]">FY2026 Observed Window</span>
                  </div>
                  <p className="text-sm font-medium text-[#333831] mt-0.5">
                    Total Invoiced Gross Revenue reached{' '}
                    <span className="font-semibold text-[#526044]">
                      {formatCurrency(overview.data.total_gross_sales)}
                    </span>{' '}
                    across {formatNumber(overview.data.total_orders)} orders with an 89.8% on-time delivery rate.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0 self-end md:self-auto text-xs text-[#526044]">
                <span className="px-3 py-1.5 rounded-lg bg-white border border-[#CAD8C5] font-semibold flex items-center gap-1 shadow-xs">
                  <span>100 SKUs Monitored</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>

            {/* Standard Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <KPICard
                label="Gross Revenue"
                value={formatCurrency(overview.data.total_gross_sales)}
                icon={IndianRupee}
                context={`${overview.data.currency} Invoiced`}
                iconColor="text-[#526044]"
              />
              <KPICard
                label="Total Orders"
                value={formatNumber(overview.data.total_orders)}
                icon={ShoppingCart}
                context={`${formatNumber(overview.data.total_customers)} unique buyers`}
                iconColor="text-[#7E8F6A]"
              />
              <KPICard
                label="Units Sold"
                value={formatNumber(overview.data.total_units_sold)}
                icon={Package}
                context={`Across ${formatNumber(overview.data.total_products)} catalog SKUs`}
                iconColor="text-[#526044]"
              />
              <KPICard
                label="Avg. Order Value"
                value={formatCurrency(overview.data.average_order_value)}
                icon={TrendingUp}
                context="Basket yield per order"
                iconColor="text-[#7E8F6A]"
              />
              <KPICard
                label="Delivery Rate"
                value={formatPercent(overview.data.delivery_rate)}
                icon={CheckCircle}
                context={`${formatNumber(overview.data.delivered_orders)} orders fulfilled`}
                iconColor="text-[#526044]"
              />
              <KPICard
                label="Return Rate"
                value={formatPercent(overview.data.return_rate)}
                icon={RotateCcw}
                context={`${formatNumber(overview.data.returned_orders)} items returned`}
                iconColor="text-[#C88E72]"
              />
            </div>
          </div>
        ) : null}
      </section>

      {/* Visual Analytics Grid: Sales Trajectory & Category Share */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SalesTrendChart />
        <CategoryPerformance />
      </section>

      {/* Flagship Catalog Performance Table */}
      <section>
        <TopProductsTable />
      </section>

      {/* Operational Triad: Inventory, Logistics & Returns */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <InventoryHealth />
        <ShippingPerformance />
        <ReturnsSummary />
      </section>
    </div>
  );
}
