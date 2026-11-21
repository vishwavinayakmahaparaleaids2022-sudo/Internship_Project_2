'use client';

import { useState, useEffect } from 'react';
import { Package, Warehouse, IndianRupee, AlertTriangle, RefreshCw, EyeOff } from 'lucide-react';
import { formatCurrency, formatCurrencyCompact, formatNumber } from '@/lib/utils/formatting';
import { fetchOverviewKPIs, fetchInventoryOverview } from '@/lib/api/analytics';
import { fetchInventoryRiskOverview, fetchZeroDemandAnalysis } from '@/lib/api/demand';
import KPICard from '@/components/dashboard/KPICard';
import { KPICardSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

interface ProductKpis {
  totalSkus: number;
  totalStockUnits: number;
  catalogGrossSales: number;
  lowStockSkus: number;
  lowStockPct: number;
  reorderRequiredSkus: number;
  reorderUnitsNeeded: number;
  zeroDemandSkus: number;
  zeroDemandPct: number;
  zeroDemandRetailExposure: number;
}

export default function ProductKpiCards() {
  const [data, setData] = useState<ProductKpis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadKpis = async () => {
    setLoading(true);
    setError(null);
    try {
      const [overview, invOverview, riskOverview, zeroDemand] = await Promise.all([
        fetchOverviewKPIs(),
        fetchInventoryOverview(),
        fetchInventoryRiskOverview(),
        fetchZeroDemandAnalysis(),
      ]);

      setData({
        totalSkus: overview.total_products,
        totalStockUnits: invOverview.total_stock_units,
        catalogGrossSales: overview.total_gross_sales,
        lowStockSkus: riskOverview.low_stock_skus,
        lowStockPct: riskOverview.low_stock_percentage,
        reorderRequiredSkus: riskOverview.reorder_required_skus,
        reorderUnitsNeeded: riskOverview.total_required_replenishment_units,
        zeroDemandSkus: zeroDemand.zero_demand_sku_count,
        zeroDemandPct: zeroDemand.zero_demand_percentage,
        zeroDemandRetailExposure: zeroDemand.total_retail_inventory_value_exposure,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load product KPIs';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadKpis();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <KPICardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadKpis} />;
  }

  if (!data) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <KPICard
        label="Total SKUs"
        value={formatNumber(data.totalSkus)}
        icon={Package}
        context="15 sport disciplines"
        iconColor="text-blue-400"
      />
      <KPICard
        label="Total Stock"
        value={formatNumber(data.totalStockUnits)}
        icon={Warehouse}
        context="Physical units on hand"
        iconColor="text-cyan-400"
      />
      <KPICard
        label="Gross Revenue"
        value={formatCurrency(data.catalogGrossSales)}
        icon={IndianRupee}
        context="Catalog Gross Sales"
        iconColor="text-emerald-400"
      />
      <KPICard
        label="Low-Stock SKUs"
        value={`${formatNumber(data.lowStockSkus)} (${data.lowStockPct.toFixed(1)}%)`}
        icon={AlertTriangle}
        context="Stock below reorder point"
        iconColor="text-amber-400"
      />
      <KPICard
        label="Reorder Needed"
        value={`${formatNumber(data.reorderRequiredSkus)} SKUs`}
        icon={RefreshCw}
        context={`${formatNumber(data.reorderUnitsNeeded)} units required`}
        iconColor="text-rose-400"
      />
      <KPICard
        label="Zero-Demand SKUs"
        value={`${formatNumber(data.zeroDemandSkus)} (${data.zeroDemandPct.toFixed(1)}%)`}
        icon={EyeOff}
        context={`Retail Exp: ${formatCurrencyCompact(data.zeroDemandRetailExposure)}*`}
        iconColor="text-purple-400"
      />
    </div>
  );
}
