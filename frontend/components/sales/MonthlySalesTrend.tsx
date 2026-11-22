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

  const getActiveStroke = () => {
    if (metric === 'revenue') return '#526044';
    if (metric === 'orders') return '#7E8F6A';
    return '#C88E72';
  };

  const getActiveFill = () => {
    if (metric === 'revenue') return '#7E8F6A';
    if (metric === 'orders') return '#CAD8C5';
    return '#DCD4C5';
  };

  const formatYAxis = (v: number) => {
    if (metric === 'revenue') return formatCurrencyCompact(v);
    return formatNumber(v);
  };

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] overflow-hidden min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <SectionHeader 
          title="Monthly Sales Trajectory" 
          description="Sequential demand trends and month-over-month rate of variation" 
        />
        <div className="flex items-center gap-1 bg-[#F7F6F0] p-1 rounded-lg border border-[#EAE6DC] self-start sm:self-auto">
          <button
            onClick={() => setMetric('revenue')}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
              metric === 'revenue'
                ? 'bg-[#526044] text-white shadow-xs'
                : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
            }`}
          >
            Revenue
          </button>
          <button
            onClick={() => setMetric('orders')}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
              metric === 'orders'
                ? 'bg-[#526044] text-white shadow-xs'
                : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
            }`}
          >
            Orders
          </button>
          <button
            onClick={() => setMetric('units')}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
              metric === 'units'
                ? 'bg-[#526044] text-white shadow-xs'
                : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
            }`}
          >
            Units
          </button>
        </div>
      </div>

      <div className="h-64 mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={enrichedData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="warmMetricGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={getActiveFill()} stopOpacity={0.35} />
                <stop offset="95%" stopColor={getActiveFill()} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#EAE5DB" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#787D74', fontSize: 11 }}
              axisLine={{ stroke: '#E2DDD2' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatYAxis}
              tick={{ fill: '#787D74', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={65}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2DDD2',
                borderRadius: '8px',
                fontSize: '12px',
                boxShadow: '0 4px 12px rgba(51, 56, 49, 0.08)',
                color: '#333831',
              }}
              labelStyle={{ color: '#333831', fontWeight: 600, marginBottom: 4 }}
              formatter={(value, _name, props) => {
                const item = props.payload as typeof enrichedData[0];
                const formattedVal =
                  metric === 'revenue'
                    ? formatCurrency(Number(value))
                    : formatNumber(Number(value));
                const momVal =
                  metric === 'revenue'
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
              stroke={getActiveStroke()}
              strokeWidth={2.2}
              fill="url(#warmMetricGradient)"
              dot={{ r: 3, fill: getActiveStroke(), stroke: '#FFFFFF', strokeWidth: 1.5 }}
              activeDot={{ r: 5, fill: getActiveFill(), stroke: getActiveStroke(), strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Sequential MoM Progression Strip */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-4 mt-2 border-t border-[#EDE8DF]">
        {enrichedData.map((m) => {
          const delta = metric === 'revenue' ? m.momRevenue : metric === 'orders' ? m.momOrders : m.momUnits;
          return (
            <div key={m.month} className="p-2.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC] text-center">
              <p className="text-[10px] text-[#787D74] font-medium truncate uppercase tracking-wider">{m.label}</p>
              <p className="text-xs font-semibold text-[#333831] mt-0.5">
                {metric === 'revenue' ? formatCurrencyCompact(m.gross_sales) : formatNumber(metric === 'orders' ? m.orders : m.quantity_sold)}
              </p>
              <div className="flex items-center justify-center gap-0.5 mt-1 text-[10px]">
                {delta === null ? (
                  <span className="text-[#787D74] flex items-center gap-0.5">
                    <Minus className="w-2.5 h-2.5" /> Base
                  </span>
                ) : delta >= 0 ? (
                  <span className="text-[#526044] font-semibold flex items-center gap-0.5">
                    <TrendingUp className="w-2.5 h-2.5" /> +{delta.toFixed(0)}%
                  </span>
                ) : (
                  <span className="text-[#C88E72] font-semibold flex items-center gap-0.5">
                    <TrendingDown className="w-2.5 h-2.5" /> {delta.toFixed(0)}%
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-[#787D74] italic mt-3">
        * Dataset window spans Jan 1 – Aug 31, 2026 (243 calendar days). MoM metrics indicate sequential monthly variation; YoY comparisons are excluded due to single-year historical bounds.
      </p>
    </div>
  );
}
