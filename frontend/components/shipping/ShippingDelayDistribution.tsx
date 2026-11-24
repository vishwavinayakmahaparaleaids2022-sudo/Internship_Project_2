'use client';

import { Clock, ShieldAlert, BarChart3 } from 'lucide-react';
import type { ShippingDelayStatsResponse } from '@/types/api';
import { formatNumber, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchShippingDelays } from '@/lib/api/analytics';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function ShippingDelayDistribution() {
  const { data, loading, error, refetch } = useApiData<ShippingDelayStatsResponse>(fetchShippingDelays);

  if (loading) {
    return <ChartSkeleton />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  if (!data) return null;

  const maxPct = Math.max(...data.delay_distribution.map((d) => d.percentage), 1);

  return (
    <div className="bg-white border border-[#EDE8DF] rounded-xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EDE8DF] pb-4">
        <div>
          <h3 className="text-base font-bold text-[#333831]">Delivery Delay Distribution</h3>
          <p className="text-xs text-[#787D74] mt-0.5">
            Empirical latency histogram across all 501 completed deliveries.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-md bg-[#F7F6F0] border border-[#EDE8DF] font-medium text-[#333831]">
            Median: {data.median_delay.toFixed(1)}d
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#F7F6F0] border border-[#EDE8DF] font-medium text-[#333831]">
            Avg: {data.average_delay.toFixed(2)}d
          </span>
        </div>
      </div>

      {/* Delay Bars */}
      <div className="space-y-3.5">
        {data.delay_distribution.map((bucket) => {
          const isZero = bucket.delay_days === 0;
          const barColor = isZero ? 'bg-[#526044]' : bucket.delay_days >= 3 ? 'bg-[#C88E72]' : 'bg-[#B58A63]';

          return (
            <div key={bucket.delay_days} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#333831]">
                  {isZero ? '0 Days (On-Time)' : `${bucket.delay_days} ${bucket.delay_days === 1 ? 'Day' : 'Days'} Delay`}
                </span>
                <span className="tabular-nums text-[#787D74]">
                  <strong className="text-[#333831]">{formatNumber(bucket.count)}</strong> orders ({formatPercent(bucket.percentage, 1)})
                </span>
              </div>
              <div className="w-full bg-[#EDE8DF]/60 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${(bucket.percentage / maxPct) * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Risk Distribution Breakdown */}
      {data.risk_distribution && (
        <div className="pt-4 border-t border-[#EDE8DF] space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#787D74]">
            Pre-Dispatch Transit Risk Categorization (750 Shipments)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-[#FAF9F5] border border-[#EDE8DF] flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-[11px] text-[#787D74]">On-Time Expected</p>
                <p className="text-base font-bold text-[#526044]">{formatNumber(data.risk_distribution['On Time'] ?? 0)}</p>
              </div>
              <div className="w-2 h-2 rounded-full bg-[#526044]" />
            </div>

            <div className="p-3 rounded-lg bg-[#FAF9F5] border border-[#EDE8DF] flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-[11px] text-[#787D74]">Medium Transit Risk</p>
                <p className="text-base font-bold text-[#B58A63]">{formatNumber(data.risk_distribution['Medium Risk'] ?? 0)}</p>
              </div>
              <div className="w-2 h-2 rounded-full bg-[#B58A63]" />
            </div>

            <div className="p-3 rounded-lg bg-[#FAF9F5] border border-[#EDE8DF] flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-[11px] text-[#787D74]">High Delay Risk</p>
                <p className="text-base font-bold text-[#C88E72]">{formatNumber(data.risk_distribution['High Risk'] ?? 0)}</p>
              </div>
              <div className="w-2 h-2 rounded-full bg-[#C88E72]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
