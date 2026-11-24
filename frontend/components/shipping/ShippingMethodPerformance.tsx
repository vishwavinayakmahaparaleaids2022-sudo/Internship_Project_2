'use client';

import { Truck, CheckCircle2, AlertCircle } from 'lucide-react';
import type { ShippingMethodItem } from '@/types/api';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchShippingMethods } from '@/lib/api/analytics';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function ShippingMethodPerformance() {
  const { data, loading, error, refetch } = useApiData<ShippingMethodItem[]>(fetchShippingMethods);

  if (loading) {
    return <ChartSkeleton />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-white border border-[#EDE8DF] rounded-xl p-6 text-center text-sm text-[#787D74]">
        No shipping method data available.
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#EDE8DF] rounded-xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EDE8DF] pb-4">
        <div>
          <h3 className="text-base font-bold text-[#333831]">Fulfillment Method & SLA Breakdown</h3>
          <p className="text-xs text-[#787D74] mt-0.5">
            On-time delivery performance and transit cost across carrier tiers.
          </p>
        </div>
        <span className="text-xs font-medium text-[#526044] bg-[#E8EDE4] px-2.5 py-1 rounded-full border border-[#CAD8C5] self-start sm:self-auto">
          {data.length} Carrier Tiers
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#EDE8DF] text-[11px] font-semibold text-[#787D74] uppercase tracking-wider">
              <th className="pb-3 pr-4">Shipping Method</th>
              <th className="pb-3 px-4 text-right">Dispatched</th>
              <th className="pb-3 px-4 text-right">Delivered (SLA)</th>
              <th className="pb-3 px-4 text-right">On-Time %</th>
              <th className="pb-3 px-4 text-right">Avg. Delay</th>
              <th className="pb-3 pl-4 text-right">Avg. Freight</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE8DF]/60">
            {data.map((item) => {
              const deliveredTotal = item.on_time_count + item.delayed_count;
              const onTimeRate = deliveredTotal > 0 ? (item.on_time_count / deliveredTotal) * 100 : 0;

              return (
                <tr key={item.shipping_method} className="hover:bg-[#FAF9F5] transition-colors">
                  <td className="py-3.5 pr-4 font-medium text-[#333831] flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-[#F7F6F0] border border-[#EDE8DF] text-[#526044]">
                      <Truck className="w-3.5 h-3.5" />
                    </div>
                    <span>{item.shipping_method}</span>
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-[#333831]">
                    {formatNumber(item.shipment_count)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-[#787D74]">
                    <span className="text-[#526044] font-medium">{item.on_time_count}</span>
                    <span className="mx-1">/</span>
                    <span className="text-[#C88E72] font-medium">{item.delayed_count}</span>
                    <span className="text-xs text-[#9A9E95] ml-1.5">({deliveredTotal})</span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 bg-[#EDE8DF] h-1.5 rounded-full overflow-hidden hidden sm:block">
                        <div
                          className="bg-[#526044] h-full rounded-full"
                          style={{ width: `${Math.min(100, Math.max(0, onTimeRate))}%` }}
                        />
                      </div>
                      <span className="tabular-nums font-semibold text-[#333831]">
                        {formatPercent(onTimeRate, 1)}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-[#787D74]">
                    {item.average_delay.toFixed(2)} days
                  </td>
                  <td className="py-3.5 pl-4 text-right tabular-nums font-medium text-[#333831]">
                    {formatCurrency(item.average_shipping_cost)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="p-3.5 rounded-lg bg-[#FAF9F5] border border-[#EDE8DF] flex flex-wrap items-center justify-between gap-3 text-xs text-[#787D74]">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#526044]" />
            On-Time Orders
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C88E72]" />
            Delayed Orders
          </span>
        </div>
        <span>Delivered denominator excludes in-transit / unrecorded deliveries</span>
      </div>
    </div>
  );
}
