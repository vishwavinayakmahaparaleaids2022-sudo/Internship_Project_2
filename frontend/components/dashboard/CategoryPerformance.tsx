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

const COLORS = ['#3b82f6', '#6366f1', '#8b5cf6', '#a78bfa', '#60a5fa', '#818cf8', '#7c3aed', '#4f46e5'];

export default function CategoryPerformance() {
  const { data, loading, error, refetch } = useApiData<CategorySalesItem[]>(fetchCategorySales);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const sorted = [...data].sort((a, b) => b.gross_sales - a.gross_sales);

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
      <SectionHeader title="Category Performance" />
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={sorted} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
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
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={90}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(value, _name, props) => [
                `${formatCurrency(Number(value))} (${formatPercent((props.payload as CategorySalesItem).percentage_contribution)})`,
                'Revenue',
              ]}
            />
            <Bar dataKey="gross_sales" radius={[0, 4, 4, 0]} maxBarSize={28}>
              {sorted.map((_, idx) => (
                <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
