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
  badge,
  iconColor,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  badge?: string;
  iconColor: string;
}) {
  return (
    <div className="flex items-start gap-3 p-3.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC] transition-all hover:bg-[#F2EFE8]">
      <div className={`p-2 rounded-lg bg-white border border-[#E2DDD2] shadow-xs ${iconColor} shrink-0 mt-0.5`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium tracking-wide uppercase text-[#787D74] truncate">{label}</p>
        <p className="text-base font-semibold text-[#333831] mt-0.5 tracking-tight">{value}</p>
        {badge && <p className="text-[11px] text-[#787D74] mt-0.5">{badge}</p>}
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
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 shadow-[0_1px_3px_rgba(51,56,49,0.04)] flex flex-col justify-between">
      <div>
        <SectionHeader title="Inventory Health" description="Physical warehouse stock levels" />
        <div className="grid grid-cols-2 gap-3 mt-4">
          <MiniStat
            icon={Warehouse}
            label="Total Stock"
            value={formatNumber(d.total_stock_units)}
            badge="Units in hubs"
            iconColor="text-[#526044]"
          />
          <MiniStat
            icon={AlertTriangle}
            label="Low Stock"
            value={formatNumber(d.low_stock_sku_count)}
            badge={`${formatPercent((d.low_stock_sku_count / d.total_skus) * 100)} of SKUs`}
            iconColor="text-[#C88E72]"
          />
          <MiniStat
            icon={PackageX}
            label="Out of Stock"
            value={formatNumber(d.out_of_stock_count)}
            badge="Zero inventory"
            iconColor="text-[#B55A42]"
          />
          <MiniStat
            icon={RefreshCw}
            label="Reorder Queue"
            value={r ? formatNumber(r.reorder_required_skus) : formatNumber(d.reorder_required_count)}
            badge={r ? `${formatNumber(r.total_required_replenishment_units)} units` : 'SKUs needing replenishment'}
            iconColor="text-[#7E8F6A]"
          />
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-[#EDE8DF] flex items-center justify-between text-xs text-[#787D74]">
        <span>Coverage base: {d.total_skus} Active Catalog SKUs</span>
        <span className="font-medium text-[#526044]">SQLite Verified</span>
      </div>
    </div>
  );
}
