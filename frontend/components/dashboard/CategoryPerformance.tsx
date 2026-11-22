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
import { formatCurrencyCompact, formatCurrency, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchCategorySales } from '@/lib/api/analytics';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const WARM_CATEGORY_PALETTE = [
  '#7E8F6A', // Soft Olive
  '#526044', // Deep Olive
  '#A5BAA0', // Eucalyptus
  '#C88E72', // Soft Terracotta
  '#DCD4C5', // Warm Sand
  '#96A685', // Sage Green
  '#B58A63', // Clay
  '#6F7A65', // Dark Sage
];

export default function CategoryPerformance() {
  const { data, loading, error, refetch } = useApiData<CategorySalesItem[]>(fetchCategorySales);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const sorted = [...data].sort((a, b) => b.gross_sales - a.gross_sales);

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)]">
      <SectionHeader 
        title="Category Contribution" 
        description="Gross revenue volume breakdown across 8 primary sport disciplines" 
      />
      <div className="h-64 mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={sorted} layout="vertical" margin={{ top: 0, right: 12, left: 4, bottom: 0 }}>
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
              formatter={(value, _name, props) => [
                `${formatCurrency(Number(value))} (${formatPercent((props.payload as CategorySalesItem).percentage_contribution)})`,
                'Revenue',
              ]}
            />
            <Bar dataKey="gross_sales" radius={[0, 4, 4, 0]} maxBarSize={22}>
              {sorted.map((_, idx) => (
                <Cell key={idx} fill={WARM_CATEGORY_PALETTE[idx % WARM_CATEGORY_PALETTE.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
