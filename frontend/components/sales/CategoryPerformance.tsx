'use client';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import type { CategorySalesItem } from '@/types/api';
import { formatCurrencyCompact, formatCurrency, formatPercent, formatNumber } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchCategorySales } from '@/lib/api/analytics';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const CATEGORY_COLORS = [
  '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
  '#06b6d4', '#0ea5e9', '#2563eb', '#4f46e5', '#7c3aed',
  '#9333ea', '#c026d3', '#38bdf8', '#818cf8', '#a78bfa',
];

export default function CategoryPerformance() {
  const { data, loading, error, refetch } = useApiData<CategorySalesItem[]>(fetchCategorySales);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const sorted = [...data].sort((a, b) => b.gross_sales - a.gross_sales);

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 overflow-hidden min-w-0">
      <div className="flex items-center justify-between mb-2">
        <SectionHeader title="Category Performance (15 Sport Segments)" />
        <span className="text-xs text-slate-400 font-medium">
          {sorted.length} Categories Ranked
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-4">
        Gross revenue, physical unit volume, and relative commercial contribution by sport discipline.
      </p>

      <div className="h-[360px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={sorted}
            layout="vertical"
            margin={{ top: 0, right: 20, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={(v: number) => formatCurrencyCompact(v)}
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={{ stroke: '#334155' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="category"
              tick={{ fill: '#cbd5e1', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={95}
              interval={0}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(value, _name, props) => {
                const item = props.payload as CategorySalesItem;
                return [
                  <div key="tooltip" className="space-y-1">
                    <p className="font-semibold text-slate-100">{formatCurrency(Number(value))}</p>
                    <p className="text-xs text-slate-400">
                      Share: <span className="text-slate-200 font-medium">{formatPercent(item.percentage_contribution)}</span>
                    </p>
                    <p className="text-xs text-slate-400">
                      Orders: <span className="text-slate-200 font-medium">{formatNumber(item.orders)}</span> | Units: <span className="text-slate-200 font-medium">{formatNumber(item.quantity_sold)}</span>
                    </p>
                  </div>,
                  'Revenue',
                ];
              }}
            />
            <Bar dataKey="gross_sales" radius={[0, 4, 4, 0]} maxBarSize={16} isAnimationActive={false}>
              {sorted.map((_, idx) => (
                <Cell key={idx} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
