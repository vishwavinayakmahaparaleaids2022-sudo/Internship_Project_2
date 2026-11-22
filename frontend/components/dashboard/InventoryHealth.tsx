'use client';

import { Warehouse, AlertTriangle, PackageX, RefreshCw } from 'lucide-react';
import type { InventoryOverview } from '@/types/api';
import type { InventoryRiskSummary } from '@/types/api';
import { formatNumber, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchInventoryOverview } from '@/lib/api/analytics';
import { fetchInventoryRiskOverview } from '@/lib/api/inventory';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function InventoryHealth() {
  const inv = useApiData<InventoryOverview>(fetchInventoryOverview);
  const risk = useApiData<InventoryRiskSummary>(fetchInventoryRiskOverview);

  const loading = inv.loading || risk.loading;
  const error = inv.error || risk.error;

  if (loading) return <ChartSkeleton />;
  if (error)
    return (
      <ErrorState
        message={error}
        onRetry={() => {
          inv.refetch();
          risk.refetch();
        }}
      />
    );
  if (!inv.data) return null;

  const d = inv.data;
  const r = risk.data;

  const stats = [
    {
      icon: Warehouse,
      label: 'Total stock',
      value: formatNumber(d.total_stock_units),
      sub: 'units in hubs',
      color: 'text-[#526044]',
    },
    {
      icon: AlertTriangle,
      label: 'Low stock',
      value: formatNumber(d.low_stock_sku_count),
      sub: `${formatPercent((d.low_stock_sku_count / d.total_skus) * 100)} of SKUs`,
      color: 'text-[#C88E72]',
    },
    {
      icon: PackageX,
      label: 'Out of stock',
      value: formatNumber(d.out_of_stock_count),
      sub: 'zero inventory',
      color: 'text-[#B55A42]',
    },
    {
      icon: RefreshCw,
      label: 'Reorder queue',
      value: r ? formatNumber(r.reorder_required_skus) : formatNumber(d.reorder_required_count),
      sub: r ? `${formatNumber(r.total_required_replenishment_units)} units` : 'needing replenishment',
      color: 'text-[#7E8F6A]',
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-[#E2DDD2] p-5 flex flex-col">
      <h3 className="text-[15px] font-semibold text-[#333831] tracking-tight mb-4">
        Inventory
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
        {d.total_skus} catalog SKUs monitored
      </div>
    </div>
  );
}
