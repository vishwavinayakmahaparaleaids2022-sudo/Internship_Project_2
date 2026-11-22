'use client';

import { Truck, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import type { ShippingOverview } from '@/types/api';
import { formatNumber, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchShippingOverview } from '@/lib/api/analytics';
import SectionHeader from '@/components/ui/SectionHeader';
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
      label: 'Total Shipments',
      value: formatNumber(data.total_shipments),
      badge: 'Fulfilled orders',
      iconColor: 'text-[#526044]',
    },
    {
      icon: CheckCircle,
      label: 'On-Time Fulfillment',
      value: formatPercent(data.delivery_performance_percentage),
      badge: `${formatNumber(data.on_time_shipments)} on schedule`,
      iconColor: 'text-[#7E8F6A]',
    },
    {
      icon: AlertCircle,
      label: 'Delayed Dispatch',
      value: formatNumber(data.delayed_shipments),
      badge: `${formatPercent((data.delayed_shipments / data.total_shipments) * 100)} of routes`,
      iconColor: 'text-[#C88E72]',
    },
    {
      icon: Clock,
      label: 'Avg. Route Latency',
      value: `${data.average_delivery_delay.toFixed(1)} days`,
      badge: 'Mean delivery transit',
      iconColor: 'text-[#787D74]',
    },
  ];

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 shadow-[0_1px_3px_rgba(51,56,49,0.04)] flex flex-col justify-between">
      <div>
        <SectionHeader title="Logistics & Dispatch" description="Carrier delivery metrics across transit zones" />
        <div className="grid grid-cols-2 gap-3 mt-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex items-start gap-3 p-3.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC] transition-all hover:bg-[#F2EFE8]"
            >
              <div className={`p-2 rounded-lg bg-white border border-[#E2DDD2] shadow-xs ${stat.iconColor} shrink-0 mt-0.5`}>
                <stat.icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium tracking-wide uppercase text-[#787D74] truncate">{stat.label}</p>
                <p className="text-base font-semibold text-[#333831] mt-0.5 tracking-tight">{stat.value}</p>
                <p className="text-[11px] text-[#787D74] mt-0.5">{stat.badge}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-[#EDE8DF] flex items-center justify-between text-xs text-[#787D74]">
        <span>Standard & Express multi-modal</span>
        <span className="font-medium text-[#7E8F6A]">89.8% On-Time Target</span>
      </div>
    </div>
  );
}
