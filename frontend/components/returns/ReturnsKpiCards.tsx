'use client';

import { RotateCcw, IndianRupee, Percent, Layers } from 'lucide-react';
import type { ReturnsAnalytics } from '@/types/api';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchReturnsAnalytics } from '@/lib/api/analytics';
import KPICard from '@/components/ui/KPICard';
import { KPICardSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function ReturnsKpiCards() {
  const { data, loading, error, refetch } = useApiData<ReturnsAnalytics>(fetchReturnsAnalytics);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <KPICardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  if (!data) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <KPICard
        label="Returned Orders"
        value={formatNumber(data.returned_orders_count)}
        icon={RotateCcw}
        context={`${formatPercent(data.return_percentage, 2)} of 750 total orders`}
        iconColor="text-[#C88E72]"
      />
      <KPICard
        label="Gross Returned Value"
        value={formatCurrency(data.gross_sales_returned)}
        icon={IndianRupee}
        context="Refunded order amount"
        iconColor="text-[#B58A63]"
      />
      <KPICard
        label="Catalog Return Rate"
        value={formatPercent(data.return_percentage, 2)}
        icon={Percent}
        context="Calculated across all orders"
        iconColor="text-[#526044]"
      />
      <KPICard
        label="Affected Categories"
        value={formatNumber(data.category_breakdown.length)}
        icon={Layers}
        context="Categories with ≥1 return"
        iconColor="text-[#7E8F6A]"
      />
    </div>
  );
}
