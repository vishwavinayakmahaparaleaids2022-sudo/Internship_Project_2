'use client';

import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { AlertCircle, Scale } from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import { formatNumber, formatCurrencyCompact, formatPercent } from '@/lib/utils/formatting';
import { fetchInventoryValuation } from '@/lib/api/inventory';
import type { InventoryValuationResponse, ValuationAbcItem } from '@/types/api';

const ABC_CONFIG: Record<
  string,
  {
    label: string;
    badge: string;
    borderColor: string;
    bgColor: string;
    textColor: string;
    description: string;
  }
> = {
  A: {
    label: 'Class A (Top 80% Revenue)',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    borderColor: 'border-emerald-500/30',
    bgColor: 'bg-emerald-500/5',
    textColor: 'text-emerald-400',
    description: 'High revenue drivers requiring high availability and low stockout tolerance.',
  },
  B: {
    label: 'Class B (Next 15% Revenue)',
    badge: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    borderColor: 'border-blue-500/30',
    bgColor: 'bg-blue-500/5',
    textColor: 'text-blue-400',
    description: 'Secondary steady sellers with moderate turnover and standard buffer levels.',
  },
  C: {
    label: 'Class C (Bottom 5% Revenue)',
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    borderColor: 'border-amber-500/30',
    bgColor: 'bg-amber-500/5',
    textColor: 'text-amber-400',
    description: 'Low-turnover catalog tail with disproportionate capital allocation.',
  },
};

interface TooltipPayloadItem {
  name: string;
  value: number;
  dataKey: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

function ComparisonTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="bg-slate-900/95 border border-slate-700 p-3 rounded-lg shadow-xl text-xs space-y-1.5 backdrop-blur-sm">
      <span className="font-semibold text-slate-100">Class {label}</span>
      <div className="pt-1 border-t border-slate-800 space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="text-slate-400">{entry.name}:</span>
            <span
              className="font-semibold"
              style={{ color: entry.dataKey === 'salesPct' ? '#10b981' : '#6366f1' }}
            >
              {formatPercent(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AbcInventoryAnalysis() {
  const [data, setData] = useState<InventoryValuationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchInventoryValuation();
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load ABC inventory analysis');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;
  if (!data) return null;

  const abcItems = data.by_abc_tier;

  const comparisonChartData = abcItems.map((item) => ({
    name: item.abc_tier,
    tierLabel: `Class ${item.abc_tier}`,
    salesPct: item.sales_percentage,
    stockPct: item.stock_percentage,
    skuCount: item.sku_count,
    stockUnits: item.stock_units,
    retailVal: item.retail_value,
    salesRev: item.sales_revenue,
  }));

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
      <SectionHeader
        title="ABC Pareto Inventory Allocation Analysis"
        action={
          <span className="text-xs text-slate-400">
            Sales Revenue Contribution vs Physical Stock Allocation
          </span>
        }
      />
      <p className="text-xs text-slate-400 -mt-2">
        Evaluating the Pareto capital balance: identifying inventory over-allocation to low-turnover product tiers
      </p>

      {/* Comparison Chart & Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-2">
        {/* Left: Side-by-Side Grouped Bar Chart */}
        <div className="lg:col-span-5 h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={comparisonChartData}
              margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="tierLabel" stroke="#94a3b8" fontSize={11} />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                tickFormatter={(val) => `${val}%`}
              />
              <Tooltip content={<ComparisonTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                iconType="circle"
              />
              <Bar
                name="Sales Contribution (%)"
                dataKey="salesPct"
                fill="#10b981"
                radius={[4, 4, 0, 0]}
                barSize={24}
              />
              <Bar
                name="Stock Allocation (%)"
                dataKey="stockPct"
                fill="#6366f1"
                radius={[4, 4, 0, 0]}
                barSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Right: 3 Tier Breakdown Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {abcItems.map((item) => {
            const config = ABC_CONFIG[item.abc_tier] || ABC_CONFIG['C'];

            return (
              <div
                key={item.abc_tier}
                className={`p-3.5 rounded-lg border ${config.borderColor} ${config.bgColor} flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-100">
                      Class {item.abc_tier}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border ${config.badge}`}
                    >
                      {item.sku_count} SKUs
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs pt-1 border-t border-slate-800">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sales Share:</span>
                      <span className="font-semibold text-emerald-400">
                        {formatPercent(item.sales_percentage)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Stock Share:</span>
                      <span className="font-semibold text-indigo-400">
                        {formatPercent(item.stock_percentage)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Physical Stock:</span>
                      <span className="font-medium text-slate-200">
                        {formatNumber(item.stock_units)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Retail Exposure:</span>
                      <span className="font-medium text-slate-200">
                        {formatCurrencyCompact(item.retail_value)}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 mt-3 pt-2 border-t border-slate-800/80 leading-tight">
                  {config.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Strategic Capital Mismatch Insight Banner */}
      <div className="p-3.5 rounded-lg border border-amber-500/20 bg-amber-500/5 text-xs text-slate-300 flex items-start gap-3">
        <Scale className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-amber-300">
            Strategic SCM Capital Allocation Finding
          </p>
          <p className="text-slate-400 leading-relaxed text-[11px]">
            <strong className="text-slate-200">Class C products</strong> hold{' '}
            <strong className="text-amber-300">55.08% of all physical warehouse stock (51,699 units)</strong> and represent{' '}
            <strong className="text-amber-300">₹28.53Cr in retail exposure</strong>, yet contribute only{' '}
            <strong className="text-slate-200">5.00% of realized revenue</strong>. Conversely,{' '}
            <strong className="text-slate-200">Class A products</strong> hold only{' '}
            <strong className="text-emerald-400">27.17% of stock (25,507 units)</strong> yet drive{' '}
            <strong className="text-emerald-400">80.13% of customer sales (₹1.16Cr)</strong>. Realigning procurement thresholds for Class C items will prevent ongoing capital lockup.
          </p>
        </div>
      </div>
    </div>
  );
}
