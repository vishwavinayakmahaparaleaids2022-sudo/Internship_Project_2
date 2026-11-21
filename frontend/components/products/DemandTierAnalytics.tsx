'use client';

import { useState, useEffect } from 'react';
import { formatNumber, formatPercent, formatCurrencyCompact } from '@/lib/utils/formatting';
import { fetchZeroDemandAnalysis } from '@/lib/api/demand';
import type { ZeroDemandResponse } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import { Activity, BarChart2 } from 'lucide-react';

const TIER_META = [
  {
    tier: 'Zero',
    orderRange: '0 orders',
    count: 265,
    pct: 35.33,
    color: '#64748b', // Slate
    desc: 'No observed sales during 243-day window',
    unitsSold: 0,
    velocity: '0.00 units/day',
  },
  {
    tier: 'Low',
    orderRange: '1 order',
    count: 297,
    pct: 39.60,
    color: '#3b82f6', // Blue
    desc: 'Single customer purchase observed',
    unitsSold: 887,
    velocity: '3.65 units/day',
  },
  {
    tier: 'Moderate',
    orderRange: '2 orders',
    count: 132,
    pct: 17.60,
    color: '#10b981', // Emerald
    desc: 'Repeat customer order volume (2 orders)',
    unitsSold: 785,
    velocity: '3.23 units/day',
  },
  {
    tier: 'High',
    orderRange: '3+ orders',
    count: 56,
    pct: 7.47,
    color: '#f59e0b', // Amber
    desc: 'High velocity SKUs (up to 7 orders / SKU)',
    unitsSold: 502,
    velocity: '2.07 units/day',
  },
];

export default function DemandTierAnalytics() {
  const [zeroData, setZeroData] = useState<ZeroDemandResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const zd = await fetchZeroDemandAnalysis();
      setZeroData(zd);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load demand tier analytics';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 overflow-hidden min-w-0 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-2">
          <SectionHeader title="Observed Demand Tiers & Velocity" />
          <span className="text-xs text-slate-400 font-medium">Historical Order Counts</span>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Categorization based on discrete transaction frequency across the 243-day sales window.
        </p>

        {/* 4 Tiers Bar Stack */}
        <div className="space-y-3 mb-4">
          {TIER_META.map((t) => (
            <div key={t.tier} className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                  <span className="font-bold text-slate-200">{t.tier} Demand</span>
                  <span className="text-[11px] text-slate-400 font-normal">({t.orderRange})</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-slate-100">{formatNumber(t.count)} SKUs</span>
                  <span className="text-slate-400 ml-1.5 font-medium">({formatPercent(t.pct)})</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${t.pct}%`, backgroundColor: t.color }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>{t.desc}</span>
                <span className="text-slate-300 font-medium">{t.velocity}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Zero Demand Retail Exposure Callout */}
      {zeroData && (
        <div className="pt-3 border-t border-slate-700/40">
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs">
            <div className="flex items-center justify-between font-semibold text-rose-300 mb-1">
              <span className="flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" />
                Zero-Demand Retail Inventory Exposure
              </span>
              <span>{formatCurrencyCompact(zeroData.total_retail_inventory_value_exposure)}</span>
            </div>
            <p className="text-[11px] text-rose-200/80">
              {formatNumber(zeroData.zero_demand_sku_count)} SKUs hold {formatNumber(zeroData.total_inventory_units_held)} physical stock units with zero customer transactions in 243 days.
            </p>
          </div>
          <p className="text-[10px] text-slate-500 italic mt-2">
            * Note: Tiers describe historical transaction volume (Jan–Aug 2026), NOT future-demand forecasts.
          </p>
        </div>
      )}
    </div>
  );
}
