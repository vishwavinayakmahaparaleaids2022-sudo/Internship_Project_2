'use client';

import { RotateCcw, Package, IndianRupee } from 'lucide-react';
import type { ReturnsAnalytics } from '@/types/api';
import { formatCurrency, formatPercent, formatNumber } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchReturnsAnalytics } from '@/lib/api/analytics';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function ReturnsSummary() {
  const { data, loading, error, refetch } = useApiData<ReturnsAnalytics>(fetchReturnsAnalytics);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  const stats = [
    {
      icon: RotateCcw,
      label: 'Returned',
      value: formatNumber(data.returned_orders_count),
      sub: 'orders reversed',
      color: 'text-[#C88E72]',
    },
    {
      icon: Package,
      label: 'Return rate',
      value: formatPercent(data.return_percentage),
      sub: 'of gross volume',
      color: 'text-[#B58A63]',
    },
    {
      icon: IndianRupee,
      label: 'Value',
      value: formatCurrency(data.gross_sales_returned),
      sub: 'total refunded',
      color: 'text-[#526044]',
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-[#E2DDD2] p-5 flex flex-col">
      <h3 className="text-[15px] font-semibold text-[#333831] tracking-tight mb-4">
        Returns
      </h3>
      <div className="space-y-3 flex-1">
        {stats.map((stat) => (
          <div key={stat.label} className="flex items-center gap-3">
            <stat.icon className={`w-4 h-4 ${stat.color} shrink-0`} />
            <div className="flex-1 min-w-0">
              <span className="text-xs text-[#787D74]">{stat.label}</span>
            </div>
            <div className="text-right shrink-0">
              <span className="text-sm font-semibold text-[#333831] tabular-nums">{stat.value}</span>
              <p className="text-[10px] text-[#9A9E95]">{stat.sub}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 pt-3 border-t border-[#EDE8DF]">
        <p className="text-[11px] text-[#9A9E95] leading-relaxed italic">{data.data_notice}</p>
      </div>
    </div>
  );
}
