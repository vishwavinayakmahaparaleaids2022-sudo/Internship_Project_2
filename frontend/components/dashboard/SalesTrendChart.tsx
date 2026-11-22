'use client';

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
import { formatCurrencyCompact, formatMonth, formatCurrency } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchMonthlySales } from '@/lib/api/analytics';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function SalesTrendChart() {
  const { data, loading, error, refetch } = useApiData<MonthlySalesItem[]>(fetchMonthlySales);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const chartData = data.map((item) => ({
    ...item,
    label: formatMonth(item.month),
  }));

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)]">
      <div className="flex items-center justify-between mb-4">
        <SectionHeader 
          title="Monthly Revenue Trajectory" 
          description="Gross invoiced sales across 8-month observed window (Jan – Aug 2026)" 
        />
        <div className="flex items-center gap-2 text-xs text-[#787D74] bg-[#F7F6F0] border border-[#EAE6DC] px-2.5 py-1 rounded-md">
          <span className="w-2 h-2 rounded-full bg-[#7E8F6A]"></span>
          <span>Monthly Revenue</span>
        </div>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="warmSalesGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7E8F6A" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#7E8F6A" stopOpacity={0.01} />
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
              tickFormatter={(v: number) => formatCurrencyCompact(v)}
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
              formatter={(value) => [formatCurrency(Number(value)), 'Gross Revenue']}
            />
            <Area
              type="monotone"
              dataKey="gross_sales"
              stroke="#526044"
              strokeWidth={2.2}
              fill="url(#warmSalesGradient)"
              dot={{ r: 3, fill: '#526044', stroke: '#FFFFFF', strokeWidth: 1.5 }}
              activeDot={{ r: 5, fill: '#7E8F6A', stroke: '#526044', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
