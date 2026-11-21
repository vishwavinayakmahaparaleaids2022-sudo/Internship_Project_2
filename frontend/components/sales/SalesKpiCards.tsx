'use client';

import { IndianRupee, ShoppingCart, Package, TrendingUp, Tag } from 'lucide-react';
import type { OverviewKPIs } from '@/types/api';
import { formatCurrency, formatNumber } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchOverviewKPIs } from '@/lib/api/analytics';
import KPICard from '@/components/dashboard/KPICard';
import { KPICardSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function SalesKpiCards() {
  const { data, loading, error, refetch } = useApiData<OverviewKPIs>(fetchOverviewKPIs);

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <KPICardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  if (!data) return null;

  const revPerUnit = data.total_units_sold > 0
    ? data.total_gross_sales / data.total_units_sold
    : 0;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      <KPICard
        label="Gross Revenue"
        value={formatCurrency(data.total_gross_sales)}
        icon={IndianRupee}
        context={`${data.currency} Gross Sales`}
        iconColor="text-emerald-400"
      />
      <KPICard
        label="Total Orders"
        value={formatNumber(data.total_orders)}
        icon={ShoppingCart}
        context={`${formatNumber(data.total_customers)} customer transactions`}
        iconColor="text-blue-400"
      />
      <KPICard
        label="Units Sold"
        value={formatNumber(data.total_units_sold)}
        icon={Package}
        context={`Across ${formatNumber(data.total_products)} catalog SKUs`}
        iconColor="text-indigo-400"
      />
      <KPICard
        label="Avg. Order Value"
        value={formatCurrency(data.average_order_value)}
        icon={TrendingUp}
        context="Gross revenue per order"
        iconColor="text-violet-400"
      />
      <KPICard
        label="Revenue per Unit"
        value={formatCurrency(revPerUnit)}
        icon={Tag}
        context="Realized yield per physical unit"
        iconColor="text-amber-400"
      />
    </div>
  );
}
