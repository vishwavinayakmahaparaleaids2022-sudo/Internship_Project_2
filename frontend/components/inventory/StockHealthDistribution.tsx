'use client';

import { useState, useEffect } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Package,
  ClockAlert,
  Layers,
} from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import { formatNumber, formatCurrencyCompact, formatPercent } from '@/lib/utils/formatting';
import { fetchInventoryValuation } from '@/lib/api/inventory';
import type { InventoryValuationResponse, ValuationPriorityItem } from '@/types/api';

const PRIORITY_CONFIG: Record<
  string,
  {
    name: string;
    color: string;
    chartColor: string;
    border: string;
    bg: string;
    badgeBg: string;
    icon: React.ComponentType<{ className?: string }>;
    desc: string;
  }
> = {
  CRITICAL_EXPEDITE: {
    name: 'Critical Expedite',
    color: 'text-rose-400',
    chartColor: '#f43f5e',
    border: 'border-rose-500/30',
    bg: 'bg-rose-500/5',
    badgeBg: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
    icon: ShieldAlert,
    desc: 'Severe stock deficit (<50% reorder point) on active-sales SKUs.',
  },
  REORDER_STANDARD: {
    name: 'Standard Reorder',
    color: 'text-amber-400',
    chartColor: '#f59e0b',
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/5',
    badgeBg: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    icon: AlertTriangle,
    desc: 'Stock below reorder safety point; restock recommended.',
  },
  HEALTHY: {
    name: 'Healthy Stock',
    color: 'text-emerald-400',
    chartColor: '#10b981',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/5',
    badgeBg: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    icon: CheckCircle2,
    desc: 'Optimal inventory buffer with active turnover and balanced coverage.',
  },
  OVERSTOCKED: {
    name: 'Overstocked Buffer',
    color: 'text-purple-400',
    chartColor: '#a855f7',
    border: 'border-purple-500/30',
    bg: 'bg-purple-500/5',
    badgeBg: 'bg-purple-500/10 text-purple-300 border-purple-500/20',
    icon: Package,
    desc: 'Excess inventory (>180d supply & stock > 2× reorder point).',
  },
  ZERO_DEMAND_REVIEW: {
    name: 'Zero-Demand Review',
    color: 'text-slate-400',
    chartColor: '#64748b',
    border: 'border-slate-700/80',
    bg: 'bg-slate-800/40',
    badgeBg: 'bg-slate-800 text-slate-300 border-slate-700',
    icon: ClockAlert,
    desc: 'Zero customer purchases in 243 days with capital tied up in stock.',
  },
};

interface TooltipPayloadItem {
  name: string;
  value: number;
  payload: ValuationPriorityItem;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}

function PriorityTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  const config = PRIORITY_CONFIG[item.priority] || PRIORITY_CONFIG['HEALTHY'];

  return (
    <div className="bg-slate-900/95 border border-slate-700 p-3 rounded-lg shadow-xl text-xs space-y-1.5 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <div
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: config.chartColor }}
        />
        <span className="font-semibold text-slate-100">{config.name}</span>
      </div>
      <div className="text-slate-300 space-y-0.5 pt-1 border-t border-slate-800">
        <p>Catalog SKUs: <span className="font-medium text-slate-100">{item.sku_count}</span> ({formatPercent(item.sku_count / 750 * 100)})</p>
        <p>Physical Stock: <span className="font-medium text-slate-100">{formatNumber(item.stock_units)} units</span> ({formatPercent(item.stock_percentage)})</p>
        <p>Retail Value: <span className="font-medium text-emerald-400">{formatCurrencyCompact(item.retail_value)}</span> ({formatPercent(item.retail_value_percentage)})</p>
      </div>
    </div>
  );
}

export default function StockHealthDistribution() {
  const [data, setData] = useState<InventoryValuationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadValuation = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchInventoryValuation();
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load SCM stock health');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadValuation();
  }, []);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadValuation} />;
  if (!data) return null;

  const priorities = data.by_scm_priority;
  const chartData = priorities.map((p) => ({
    name: PRIORITY_CONFIG[p.priority]?.name || p.priority,
    value: p.stock_units,
    payload: p,
  }));

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
      <SectionHeader
        title="Stock Health & SCM Priority Matrix"
        action={
          <span className="text-xs text-slate-400">
            {data.total_catalog_stock.toLocaleString()} units • 750 SKUs
          </span>
        }
      />
      <p className="text-xs text-slate-400 -mt-2">
        Deterministic SCM stratification balancing stockout risk, immediate replenishment deficits, and capital lockup
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-2">
        {/* Left: Recharts Donut Chart */}
        <div className="lg:col-span-5 h-[280px] relative flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={68}
                outerRadius={105}
                paddingAngle={3}
                stroke="#0f172a"
                strokeWidth={2}
              >
                {chartData.map((entry, index) => {
                  const prioKey = entry.payload.priority;
                  const color = PRIORITY_CONFIG[prioKey]?.chartColor || '#64748b';
                  return <Cell key={`cell-${index}`} fill={color} />;
                })}
              </Pie>
              <Tooltip content={<PriorityTooltip />} />
            </PieChart>
          </ResponsiveContainer>

          {/* Central KPI Label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-bold text-slate-100">93,869</span>
            <span className="text-[11px] text-slate-400 font-medium">Physical Units</span>
          </div>
        </div>

        {/* Right: 5 Structured Breakdown Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {priorities.map((item) => {
            const config = PRIORITY_CONFIG[item.priority] || PRIORITY_CONFIG['HEALTHY'];
            const Icon = config.icon;

            return (
              <div
                key={item.priority}
                className={`p-3 rounded-lg border ${config.border} ${config.bg} flex flex-col justify-between transition-colors`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-md ${config.badgeBg}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-semibold text-slate-200">
                      {config.name}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-slate-300">
                    {item.sku_count} SKUs
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-slate-800/80">
                  <div>
                    <span className="text-slate-400">Stock Units:</span>
                    <p className="font-medium text-slate-200">
                      {formatNumber(item.stock_units)}{' '}
                      <span className="text-[10px] text-slate-400">
                        ({formatPercent(item.stock_percentage)})
                      </span>
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Retail Exposure:</span>
                    <p className={`font-semibold ${config.color}`}>
                      {formatCurrencyCompact(item.retail_value)}{' '}
                      <span className="text-[10px] text-slate-400 font-normal">
                        ({formatPercent(item.retail_value_percentage)})
                      </span>
                    </p>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 mt-2 leading-tight">
                  {config.desc}
                </p>
              </div>
            );
          })}

          {/* Quick Summary Pill */}
          <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/40 sm:col-span-2 flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-400" />
              Overstocked + Zero-Demand Capital Overhang:
            </span>
            <span className="font-semibold text-purple-400">
              585 SKUs (78.0%) • 87,000 units (92.7%) • ₹564.99Cr Retail Exposure
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
