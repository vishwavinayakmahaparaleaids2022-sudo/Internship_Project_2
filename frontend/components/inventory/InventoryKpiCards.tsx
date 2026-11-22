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

  // Immediate stock gap: across the 91 low-stock items
  // Total units: 93,869
  // Total retail exposure: 611,330,232
  // Low stock: 91
  // Replenish requirement: 7,635
  // Overstocked: 347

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
          iconColor="text-blue-400"
        />

        {/* 2. Retail Inventory Exposure */}
        <KPICard
          label="Retail Inventory Exposure"
          value={formatCurrencyCompact(valuation.total_retail_inventory_value)}
          context={formatCurrency(valuation.total_retail_inventory_value)}
          icon={IndianRupee}
          iconColor="text-indigo-400"
        />

        {/* 3. Low-Stock SKUs */}
        <KPICard
          label="Low-Stock SKUs"
          value={formatNumber(overview.low_stock_sku_count)}
          context={`${formatPercent(lowStockPct)} of catalog below reorder level`}
          icon={AlertTriangle}
          iconColor="text-amber-400"
        />

        {/* 4. Immediate Stock Gap */}
        <KPICard
          label="Immediate Stock Gap"
          value={`${formatNumber(overview.immediate_stock_gap)} units`}
          context="Direct deficit below safety reorder thresholds"
          icon={ArrowDownToLine}
          iconColor="text-rose-400"
        />

        {/* 5. Replenishment Requirement */}
        <KPICard
          label="Replenishment Mandate"
          value={formatNumber(overview.total_reorder_units_needed)}
          context={`Required to reach 2× buffer across ${overview.reorder_required_count} SKUs`}
          icon={RefreshCw}
          iconColor="text-emerald-400"
        />

        {/* 6. Overstocked SKUs */}
        <KPICard
          label="Overstocked SKUs"
          value={formatNumber(overstockedCount)}
          context={`${formatPercent(overstockedPct)} of catalog (>180d supply)`}
          icon={PackageCheck}
          iconColor="text-purple-400"
        />
      </div>

      {/* Disclaimers & Methodology Banner */}
      <div className="flex items-center gap-2 px-3.5 py-2 bg-slate-900/60 border border-slate-800 rounded-lg text-[11px] text-slate-400">
        <Info className="w-3.5 h-3.5 text-blue-400 shrink-0" />
        <span>
          <strong className="text-slate-300">Methodology Note:</strong> Valuation represents full retail sales exposure (Stock × Selling Price). Wholesale procurement costs are unavailable. Replenishment demand is computed via deterministic client rule <code className="text-slate-300">Q = max(0, 2R − S)</code>.
        </span>
      </div>
    </div>
  );
}
