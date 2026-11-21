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
      color: 'bg-blue-500/10 text-blue-400',
    },
    {
      icon: CheckCircle,
      label: 'On-Time Deliveries',
      value: `${formatNumber(data.on_time_shipments)} (${formatPercent(data.delivery_performance_percentage)})`,
      color: 'bg-emerald-500/10 text-emerald-400',
    },
    {
      icon: AlertCircle,
      label: 'Delayed Shipments',
      value: formatNumber(data.delayed_shipments),
      color: 'bg-amber-500/10 text-amber-400',
    },
    {
      icon: Clock,
      label: 'Avg. Delay',
      value: `${data.average_delivery_delay.toFixed(1)} days`,
      color: 'bg-slate-500/10 text-slate-400',
    },
  ];

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
      <SectionHeader title="Shipping Performance" />
      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="flex items-center gap-3 p-3 rounded-lg bg-slate-900/40">
            <div className={`p-2 rounded-lg ${stat.color}`}>
              <stat.icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-400">{stat.label}</p>
              <p className="text-sm font-semibold text-slate-200">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
