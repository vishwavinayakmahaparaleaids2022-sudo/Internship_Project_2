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

const WARM_CATEGORY_COLORS = [
  '#7E8F6A', '#526044', '#A5BAA0', '#C88E72', '#DCD4C5',
  '#96A685', '#B58A63', '#6F7A65', '#8C9A7E', '#BFA992',
  '#748A70', '#859E81', '#A38F79', '#5E6D54', '#8E735B',
];

export default function CategoryPerformance() {
  const { data, loading, error, refetch } = useApiData<CategorySalesItem[]>(fetchCategorySales);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const sorted = [...data].sort((a, b) => b.gross_sales - a.gross_sales);

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] overflow-hidden min-w-0">
      <div className="flex items-center justify-between mb-2">
        <SectionHeader 
          title="Category Performance" 
          description="Gross revenue, physical unit volume, and relative commercial contribution across 15 sport categories" 
        />
        <span className="text-xs text-[#526044] font-semibold bg-[#E8EDE4] border border-[#CAD8C5] px-2.5 py-1 rounded-full shrink-0">
          {sorted.length} Categories
        </span>
      </div>

      <div className="h-[360px] mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={sorted}
            layout="vertical"
            margin={{ top: 0, right: 20, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#EAE5DB" horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={(v: number) => formatCurrencyCompact(v)}
              tick={{ fill: '#787D74', fontSize: 11 }}
              axisLine={{ stroke: '#E2DDD2' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="category"
              tick={{ fill: '#333831', fontSize: 11, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              width={100}
              interval={0}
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
              formatter={(value, _name, props) => {
                const item = props.payload as CategorySalesItem;
                return [
                  <div key="tooltip" className="space-y-1">
                    <p className="font-semibold text-[#333831]">{formatCurrency(Number(value))}</p>
                    <p className="text-xs text-[#787D74]">
                      Share: <span className="text-[#526044] font-semibold">{formatPercent(item.percentage_contribution)}</span>
                    </p>
                    <p className="text-xs text-[#787D74]">
                      Orders: <span className="text-[#333831] font-medium">{formatNumber(item.orders)}</span> | Units: <span className="text-[#333831] font-medium">{formatNumber(item.quantity_sold)}</span>
                    </p>
                  </div>,
                  'Revenue',
                ];
              }}
            />
            <Bar dataKey="gross_sales" radius={[0, 4, 4, 0]} maxBarSize={16} isAnimationActive={false}>
              {sorted.map((_, idx) => (
                <Cell key={idx} fill={WARM_CATEGORY_COLORS[idx % WARM_CATEGORY_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
