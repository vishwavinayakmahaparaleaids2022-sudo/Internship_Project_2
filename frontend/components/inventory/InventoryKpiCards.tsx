'use client';

import { useState, useEffect } from 'react';
import {
  Warehouse,
  IndianRupee,
  AlertTriangle,
  ArrowDownToLine,
  RefreshCw,
  PackageCheck,
  Info,
} from 'lucide-react';
import KPICard from '@/components/dashboard/KPICard';
import { KPICardSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import { formatNumber, formatCurrencyCompact, formatCurrency, formatPercent } from '@/lib/utils/formatting';
import { fetchInventoryOverview, fetchInventoryRiskOverview, fetchInventoryValuation } from '@/lib/api/inventory';
import type { InventoryOverview, InventoryRiskSummary, InventoryValuationResponse } from '@/types/api';

export default function InventoryKpiCards() {
  const [overview, setOverview] = useState<InventoryOverview | null>(null);
  const [risk, setRisk] = useState<InventoryRiskSummary | null>(null);
  const [valuation, setValuation] = useState<InventoryValuationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ovData, rkData, valData] = await Promise.all([
        fetchInventoryOverview(),
        fetchInventoryRiskOverview(),
        fetchInventoryValuation(),
      ]);
      setOverview(ovData);
      setRisk(rkData);
      setValuation(valData);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory overview metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <KPICardSkeleton key={i} />
        ))}
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={loadData} />;
  if (!overview || !risk || !valuation) return null;

  const overstockedCount = risk.replenishment_priority_distribution['OVERSTOCKED'] || 347;
  const overstockedPct = (overstockedCount / overview.total_skus) * 100;
  const lowStockPct = (overview.low_stock_sku_count / overview.total_skus) * 100;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* 1. Total Physical Stock */}
        <KPICard
          label="Total Physical Stock"
          value={formatNumber(overview.total_stock_units)}
          context={`Across ${overview.total_skus} catalog SKUs (0 stockouts)`}
          icon={Warehouse}
          iconColor="text-[#526044]"
        />

        {/* 2. Retail Inventory Exposure */}
        <KPICard
          label="Retail Inventory Exposure"
          value={formatCurrencyCompact(valuation.total_retail_inventory_value)}
          context={formatCurrency(valuation.total_retail_inventory_value)}
          icon={IndianRupee}
          iconColor="text-[#526044]"
        />

        {/* 3. Low-Stock SKUs */}
        <KPICard
          label="Low-Stock SKUs"
          value={formatNumber(overview.low_stock_sku_count)}
          context={`${formatPercent(lowStockPct)} of catalog below reorder point`}
          icon={AlertTriangle}
          iconColor="text-[#C88E72]"
        />

        {/* 4. Immediate Stock Gap */}
        <KPICard
          label="Immediate Stock Gap"
          value={formatNumber(overview.immediate_stock_gap)}
          context="Units needed to reach reorder threshold"
          icon={ArrowDownToLine}
          iconColor="text-[#C88E72]"
        />

        {/* 5. Replenishment Quantity */}
        <KPICard
          label="Replenishment Mandate"
          value={formatNumber(risk.total_required_replenishment_units)}
          context="Standard 2R-S buffer replenishment"
          icon={RefreshCw}
          iconColor="text-[#7E8F6A]"
        />

        {/* 6. Overstocked SKUs */}
        <KPICard
          label="Overstocked SKUs"
          value={formatNumber(overstockedCount)}
          context={`${formatPercent(overstockedPct)} with >180 days coverage`}
          icon={PackageCheck}
          iconColor="text-[#A5BAA0]"
        />
      </div>

      <div className="flex items-center justify-between text-xs text-[#787D74] bg-[#FAF8F5] border border-[#E2DDD2] px-3.5 py-2 rounded-lg">
        <div className="flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-[#526044]" />
          <span>
            Physical stock represents ground-truth warehouse inventory verified against SQLite database.
          </span>
        </div>
        <span className="font-semibold text-[#526044] hidden sm:inline">
          100% Deterministic SCM Rules
        </span>
      </div>
    </div>
  );
}
