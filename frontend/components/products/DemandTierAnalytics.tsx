'use client';

import { useState, useEffect } from 'react';
import { formatNumber, formatPercent } from '@/lib/utils/formatting';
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
    color: '#787D74', // Muted Grey
    desc: 'No observed sales during 243-day window',
    unitsSold: 0,
    velocity: '0.00 units/day',
  },
  {
    tier: 'Low',
    orderRange: '1 order',
    count: 297,
    pct: 39.60,
    color: '#CAD8C5', // Eucalyptus
    desc: 'Single customer purchase observed',
    unitsSold: 887,
    velocity: '3.65 units/day',
  },
  {
    tier: 'Moderate',
    orderRange: '2 orders',
    count: 132,
    pct: 17.60,
    color: '#7E8F6A', // Soft Olive
    desc: 'Repeat customer order volume (2 orders)',
    unitsSold: 785,
    velocity: '3.23 units/day',
  },
  {
    tier: 'High',
    orderRange: '3+ orders',
    count: 56,
    pct: 7.47,
    color: '#526044', // Deep Olive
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
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] overflow-hidden min-w-0 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-2">
          <SectionHeader 
            title="Observed Demand Tiers & Velocity" 
            description="Categorization based on discrete transaction frequency across the 243-day sales window." 
          />
          <span className="text-xs text-[#526044] font-semibold bg-[#E8EDE4] border border-[#CAD8C5] px-2.5 py-1 rounded-full shrink-0">
            Historical Velocity
          </span>
        </div>

        {/* 4 Tiers Stack */}
        <div className="space-y-3 my-4">
          {TIER_META.map((t) => (
            <div key={t.tier} className="p-3.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                  <span className="font-bold text-[#333831]">{t.tier} Demand</span>
                  <span className="text-[11px] text-[#787D74] font-normal">({t.orderRange})</span>
                </div>
                <div className="flex items-center gap-2 font-semibold">
                  <span className="text-[#333831]">{t.count} SKUs</span>
                  <span className="text-[#526044]">({t.pct.toFixed(1)}%)</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-2 w-full bg-[#EAE6DC] rounded-full overflow-hidden mb-2">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${t.pct}%`, backgroundColor: t.color }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#787D74]">
                <span>{t.desc}</span>
                <span className="font-mono">{t.unitsSold > 0 ? `${t.unitsSold} units (${t.velocity})` : '0 units'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Zero Demand Safeguard Notice */}
      <div className="p-3.5 rounded-lg bg-[#FAF8F5] border border-[#E2DDD2] flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#7E8F6A]" />
          <span className="text-[#333831] font-medium">Zero-Demand Exposure:</span>
          <span className="font-semibold text-[#526044]">{zeroData ? `${zeroData.zero_demand_sku_count} SKUs (${zeroData.zero_demand_percentage.toFixed(1)}%)` : '265 SKUs (35.3%)'}</span>
        </div>
        <span className="text-[#787D74] text-[11px]">Flagged for review</span>
      </div>
    </div>
  );
}
