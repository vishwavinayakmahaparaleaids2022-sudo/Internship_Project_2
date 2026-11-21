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
    color: '#f43f5e',
    badgeBg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    icon: AlertOctagon,
    desc: 'Severe deficit (<50% reorder) on active SKU',
  },
  REORDER_STANDARD: {
    label: 'Standard Reorder',
    color: '#f59e0b',
    badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    icon: AlertTriangle,
    desc: 'Stock below reorder level (current < reorder)',
  },
  HEALTHY: {
    label: 'Healthy Stock',
    color: '#10b981',
    badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    icon: ShieldCheck,
    desc: 'Adequate stock with active turnover & safe DOI',
  },
  OVERSTOCKED: {
    label: 'Overstocked',
    color: '#06b6d4',
    badgeBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    icon: Layers,
    desc: 'Active demand with >180 days of supply held',
  },
  ZERO_DEMAND_REVIEW: {
    label: 'Zero-Demand Review',
    color: '#6366f1',
    badgeBg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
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
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 overflow-hidden min-w-0 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-2">
          <SectionHeader title="SCM Replenishment Priority Matrix" />
          <span className="text-xs text-slate-400 font-medium">5 Deterministic Tiers</span>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Supply chain prioritization derived from stock levels, reorder thresholds, and daily demand velocity.
        </p>

        {/* Segmented Distribution Bar */}
        <div className="h-4 w-full bg-slate-900 rounded-full flex overflow-hidden p-0.5 border border-slate-800 mb-4">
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
                className="flex items-center justify-between p-2 rounded-lg bg-slate-900/50 border border-slate-800/80 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-200">{item.label}</span>
                    <p className="text-[10px] text-slate-500 hidden sm:block">{item.desc}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-slate-100">{formatNumber(item.count)} SKUs</span>
                  <span className="text-slate-400 text-[10px] ml-1.5">({formatPercent(item.pct)})</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SVI Summary Footer */}
      <div className="pt-3 border-t border-slate-700/40 flex items-center justify-between text-[11px] text-slate-400">
        <div>
          <span>Stockout Vulnerability (SVI): </span>
          <span className="text-slate-200 font-medium">Mean {data.stockout_vulnerability_stats.mean_svi}</span>
          <span className="text-slate-500 mx-1">|</span>
          <span className="text-slate-200 font-medium">Max {data.stockout_vulnerability_stats.max_svi}</span>
        </div>
        <div className="text-emerald-400 font-medium">
          Active Stockouts: 0 SKUs
        </div>
      </div>
    </div>
  );
}
