'use client';

import { Truck, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import type { ShippingOverview } from '@/types/api';
import { formatNumber, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchShippingOverview } from '@/lib/api/analytics';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function ShippingPerformance() {
  const { data, loading, error, refetch } = useApiData<ShippingOverview>(fetchShippingOverview);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  const stats = [
    {
      icon: Truck,
      label: 'Shipments',
      value: formatNumber(data.total_shipments),
      sub: 'fulfilled orders',
      color: 'text-[#526044]',
    },
    {
      icon: CheckCircle,
      label: 'On-time',
      value: formatPercent(data.delivery_performance_percentage),
      sub: `${formatNumber(data.on_time_shipments)} on schedule`,
      color: 'text-[#7E8F6A]',
    },
    {
      icon: AlertCircle,
      label: 'Delayed',
      value: formatNumber(data.delayed_shipments),
      sub: `${formatPercent((data.delayed_shipments / data.total_shipments) * 100)} of routes`,
      color: 'text-[#C88E72]',
    },
    {
      icon: Clock,
      label: 'Avg. transit',
      value: `${data.average_delivery_delay.toFixed(1)}d`,
      sub: 'mean delivery latency',
      color: 'text-[#787D74]',
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-[#E2DDD2] p-5 flex flex-col">
      <h3 className="text-[15px] font-semibold text-[#333831] tracking-tight mb-4">
        Logistics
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
      <div className="mt-4 pt-3 border-t border-[#EDE8DF] text-[11px] text-[#9A9E95]">
        Standard & express multi-modal
      </div>
    </div>
  );
}
