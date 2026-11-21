'use client';

import { Warehouse, AlertTriangle, PackageX, RefreshCw } from 'lucide-react';
import type { InventoryOverview } from '@/types/api';
import type { InventoryRiskSummary } from '@/types/api';
import { formatNumber, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchInventoryOverview } from '@/lib/api/analytics';
import { fetchInventoryRiskOverview } from '@/lib/api/inventory';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

function MiniStat({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-900/40">
      <div className={`p-2 rounded-lg ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-sm font-semibold text-slate-200">{value}</p>
      </div>
    </div>
  );
}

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

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
      <SectionHeader title="Inventory Health" />
      <div className="grid grid-cols-2 gap-3">
        <MiniStat
          icon={Warehouse}
          label="Total Stock Units"
          value={formatNumber(d.total_stock_units)}
          color="bg-blue-500/10 text-blue-400"
        />
        <MiniStat
          icon={AlertTriangle}
          label="Low Stock SKUs"
          value={`${d.low_stock_sku_count} (${formatPercent(
            (d.low_stock_sku_count / d.total_skus) * 100
          )})`}
          color="bg-amber-500/10 text-amber-400"
        />
        <MiniStat
          icon={PackageX}
          label="Out of Stock"
          value={formatNumber(d.out_of_stock_count)}
          color="bg-red-500/10 text-red-400"
        />
        <MiniStat
          icon={RefreshCw}
          label="Reorder Needed"
          value={r ? `${r.reorder_required_skus} SKUs (${formatNumber(r.total_required_replenishment_units)} units)` : formatNumber(d.reorder_required_count)}
          color="bg-indigo-500/10 text-indigo-400"
        />
      </div>
    </div>
  );
}
