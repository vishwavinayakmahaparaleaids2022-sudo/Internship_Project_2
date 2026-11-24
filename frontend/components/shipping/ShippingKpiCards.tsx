'use client';

import { CheckCircle2, Clock, AlertTriangle, Truck } from 'lucide-react';
import type { ShippingOverview } from '@/types/api';
import { formatNumber, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchShippingOverview } from '@/lib/api/analytics';
import KPICard from '@/components/ui/KPICard';
import { KPICardSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function ShippingKpiCards() {
  const { data, loading, error, refetch } = useApiData<ShippingOverview>(fetchShippingOverview);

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

  const delayedPct = data.delivered_shipments > 0
    ? (data.delayed_shipments / data.delivered_shipments) * 100
    : 0;

  const inTransitCount = data.total_shipments - data.delivered_shipments;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <KPICard
        label="Delivered On-Time SLA"
        value={formatPercent(data.delivery_performance_percentage, 1)}
        icon={CheckCircle2}
        context={`${formatNumber(data.on_time_shipments)} of ${formatNumber(data.delivered_shipments)} delivered orders`}
        iconColor="text-[#526044]"
      />
      <KPICard
        label="Delayed Deliveries"
        value={formatNumber(data.delayed_shipments)}
        icon={AlertTriangle}
        context={`${formatPercent(delayedPct, 1)} of delivered orders`}
        iconColor="text-[#C88E72]"
      />
      <KPICard
        label="Avg. Delivery Delay"
        value={`${data.average_delivery_delay.toFixed(2)} days`}
        icon={Clock}
        context={`Max delay: ${data.maximum_delivery_delay} days`}
        iconColor="text-[#B58A63]"
      />
      <KPICard
        label="Total Dispatched"
        value={formatNumber(data.total_shipments)}
        icon={Truck}
        context={`${formatNumber(data.delivered_shipments)} delivered • ${formatNumber(inTransitCount)} in transit`}
        iconColor="text-[#7E8F6A]"
      />
    </div>
  );
}
