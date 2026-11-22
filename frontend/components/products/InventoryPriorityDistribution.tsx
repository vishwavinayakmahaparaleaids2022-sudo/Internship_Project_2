'use client';

import type { InventoryRiskSummary } from '@/types/api';
import { formatNumber, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchInventoryRiskOverview } from '@/lib/api/demand';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import { ShieldCheck, AlertOctagon, AlertTriangle, Layers, Clock } from 'lucide-react';

const PRIORITY_META = {
  CRITICAL_EXPEDITE: {
    label: 'Critical Expedite',
    color: '#C88E72', // Soft Terracotta
    badgeBg: 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]',
    icon: AlertOctagon,
    desc: 'Severe deficit (<50% reorder) on active SKU',
  },
  REORDER_STANDARD: {
    label: 'Standard Reorder',
    color: '#B58A63', // Clay / Ochre
    badgeBg: 'bg-[#F9F5EC] text-[#7A5B30] border-[#E5D7B8]',
    icon: AlertTriangle,
    desc: 'Stock below reorder level (current < reorder)',
  },
  HEALTHY: {
    label: 'Healthy Stock',
    color: '#526044', // Deep Olive
    badgeBg: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
    icon: ShieldCheck,
    desc: 'Adequate stock with active turnover & safe DOI',
  },
  OVERSTOCKED: {
    label: 'Overstocked',
    color: '#A5BAA0', // Eucalyptus
    badgeBg: 'bg-[#F0F4EE] text-[#4A5D44] border-[#CAD8C5]',
    icon: Layers,
    desc: 'Active demand with >180 days of supply held',
  },
  ZERO_DEMAND_REVIEW: {
    label: 'Zero-Demand Review',
    color: '#787D74', // Muted Grey
    badgeBg: 'bg-[#F4F3F0] text-[#52564E] border-[#D8D4CC]',
    icon: Clock,
    desc: 'Adequate stock but 0 orders in 243 days',
  },
};

export default function InventoryPriorityDistribution() {
  const { data, loading, error, refetch } = useApiData<InventoryRiskSummary>(fetchInventoryRiskOverview);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  const total = data.total_skus || 750;
  const dist = data.replenishment_priority_distribution;

  const priorityEntries = (
    Object.keys(PRIORITY_META) as Array<keyof typeof PRIORITY_META>
  ).map((key) => {
    const count = dist[key] || 0;
    const pct = total > 0 ? (count / total) * 100 : 0;
    return {
      key,
      count,
      pct,
      ...PRIORITY_META[key],
    };
  });

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] overflow-hidden min-w-0 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-2">
          <SectionHeader 
            title="SCM Replenishment Priority Matrix" 
            description="Supply chain prioritization derived from stock levels, reorder thresholds, and daily demand velocity." 
          />
          <span className="text-xs text-[#526044] font-semibold bg-[#E8EDE4] border border-[#CAD8C5] px-2.5 py-1 rounded-full shrink-0">
            5 Deterministic Tiers
          </span>
        </div>

        {/* Segmented Distribution Bar */}
        <div className="h-4 w-full bg-[#EAE6DC] rounded-full flex overflow-hidden p-0.5 border border-[#E2DDD2] my-4">
          {priorityEntries.map((item) => (
            <div
              key={item.key}
              style={{ width: `${item.pct}%`, backgroundColor: item.color }}
              className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-300"
              title={`${item.label}: ${item.count} SKUs (${item.pct.toFixed(1)}%)`}
            />
          ))}
        </div>

        {/* Priority Rows */}
        <div className="space-y-2 mb-4">
          {priorityEntries.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.key}
                className="flex items-center justify-between p-2.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${item.badgeBg}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </span>
                  <span className="text-xs text-[#787D74] truncate hidden sm:inline">{item.desc}</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold shrink-0">
                  <span className="text-[#333831]">{item.count} SKUs</span>
                  <span className="text-[#526044] w-12 text-right">({item.pct.toFixed(1)}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-[#EDE8DF] flex items-center justify-between text-xs text-[#787D74]">
        <span>Total Reorder Queue: {data.reorder_required_skus} SKUs</span>
        <span className="font-semibold text-[#526044]">
          {formatNumber(data.total_required_replenishment_units)} Units Required
        </span>
      </div>
    </div>
  );
}
