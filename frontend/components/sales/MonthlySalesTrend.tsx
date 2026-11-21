'use client';

import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type { MonthlySalesItem } from '@/types/api';
import { formatCurrencyCompact, formatMonth, formatCurrency, formatNumber } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchMonthlySales } from '@/lib/api/analytics';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

type MetricMode = 'revenue' | 'orders' | 'units';

export default function MonthlySalesTrend() {
  const [metric, setMetric] = useState<MetricMode>('revenue');
  const { data, loading, error, refetch } = useApiData<MonthlySalesItem[]>(fetchMonthlySales);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  // Calculate sequential Month-over-Month percentage changes
  const enrichedData = data.map((item, idx) => {
    let momRevenue: number | null = null;
    let momOrders: number | null = null;
    let momUnits: number | null = null;

    if (idx > 0) {
      const prev = data[idx - 1];
      momRevenue = prev.gross_sales > 0
        ? ((item.gross_sales - prev.gross_sales) / prev.gross_sales) * 100
        : null;
      momOrders = prev.orders > 0
        ? ((item.orders - prev.orders) / prev.orders) * 100
        : null;
      momUnits = prev.quantity_sold > 0
        ? ((item.quantity_sold - prev.quantity_sold) / prev.quantity_sold) * 100
        : null;
    }

    return {
      ...item,
      label: formatMonth(item.month),
      momRevenue,
      momOrders,
      momUnits,
    };
  });

  const getActiveKey = () => {
    if (metric === 'revenue') return 'gross_sales';
    if (metric === 'orders') return 'orders';
    return 'quantity_sold';
  };

  const getActiveLabel = () => {
    if (metric === 'revenue') return 'Gross Revenue';
    if (metric === 'orders') return 'Order Volume';
    return 'Units Sold';
  };

  const getActiveColor = () => {
    if (metric === 'revenue') return '#3b82f6';
    if (metric === 'orders') return '#10b981';
    return '#8b5cf6';
  };

  const formatYAxis = (v: number) => {
    if (metric === 'revenue') return formatCurrencyCompact(v);
    return formatNumber(v);
  };

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 overflow-hidden min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <SectionHeader title="Monthly Sales Velocity & MoM Trajectory" />
        <div className="flex items-center gap-1 bg-slate-900/60 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setMetric('revenue')}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              metric === 'revenue'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Revenue
          </button>
          <button
            onClick={() => setMetric('orders')}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              metric === 'orders'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Orders
          </button>
          <button
            onClick={() => setMetric('units')}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              metric === 'units'
                ? 'bg-purple-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Units
          </button>
        </div>
      </div>

      <div className="h-64 mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={enrichedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="metricGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={getActiveColor()} stopOpacity={0.35} />
                <stop offset="95%" stopColor={getActiveColor()} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={{ stroke: '#334155' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatYAxis}
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={65}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelStyle={{ color: '#e2e8f0', fontWeight: 600, marginBottom: 4 }}
              formatter={(value, _name, props) => {
                const item = props.payload as (typeof enrichedData)[0];
                const formattedVal = metric === 'revenue'
                  ? formatCurrency(Number(value))
                  : `${formatNumber(Number(value))} ${metric}`;
                const momVal = metric === 'revenue'
                  ? item.momRevenue
                  : metric === 'orders'
                  ? item.momOrders
                  : item.momUnits;
                const momText = momVal !== null
                  ? ` (MoM: ${momVal >= 0 ? '+' : ''}${momVal.toFixed(1)}%)`
                  : ' (Baseline)';
                return [`${formattedVal}${momText}`, getActiveLabel()];
              }}
            />
            <Area
              type="monotone"
              dataKey={getActiveKey()}
              stroke={getActiveColor()}
              strokeWidth={2}
              fill="url(#metricGradient)"
              dot={{ r: 3, fill: getActiveColor() }}
              activeDot={{ r: 5, fill: getActiveColor(), stroke: '#0f172a', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Sequential MoM Progression Strip */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-3 border-t border-slate-700/40">
        {enrichedData.map((m) => {
          const delta = metric === 'revenue' ? m.momRevenue : metric === 'orders' ? m.momOrders : m.momUnits;
          return (
            <div key={m.month} className="p-2 rounded bg-slate-900/50 text-center">
              <p className="text-[10px] text-slate-400 font-medium truncate">{m.label}</p>
              <p className="text-xs font-semibold text-slate-200 mt-0.5">
                {metric === 'revenue' ? formatCurrencyCompact(m.gross_sales) : formatNumber(metric === 'orders' ? m.orders : m.quantity_sold)}
              </p>
              <div className="flex items-center justify-center gap-0.5 mt-1 text-[10px]">
                {delta === null ? (
                  <span className="text-slate-500 flex items-center gap-0.5">
                    <Minus className="w-2.5 h-2.5" /> Base
                  </span>
                ) : delta >= 0 ? (
                  <span className="text-emerald-400 font-medium flex items-center gap-0.5">
                    <TrendingUp className="w-2.5 h-2.5" /> +{delta.toFixed(0)}%
                  </span>
                ) : (
                  <span className="text-rose-400 font-medium flex items-center gap-0.5">
                    <TrendingDown className="w-2.5 h-2.5" /> {delta.toFixed(0)}%
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-slate-500 italic mt-3">
        * Dataset window spans Jan 1 – Aug 31, 2026 (243 calendar days). MoM metrics indicate sequential monthly variation; YoY comparisons are excluded due to single-year historical bounds.
      </p>
    </div>
  );
}
