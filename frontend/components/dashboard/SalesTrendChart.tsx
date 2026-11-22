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
    <div>
      <div className="flex items-baseline justify-between mb-4">
        <div>
          <h2 className="text-[15px] font-semibold text-[#333831] tracking-tight">
            Monthly Revenue
          </h2>
          <p className="text-xs text-[#787D74] mt-0.5">
            Gross invoiced sales, Jan–Aug 2026
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#787D74]">
          <span className="w-2 h-0.5 rounded-full bg-[#526044] inline-block" />
          Revenue
        </div>
      </div>
      <div className="h-72 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="warmSalesGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7E8F6A" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#7E8F6A" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#EDE8DF" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#787D74', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              dy={6}
            />
            <YAxis
              tickFormatter={(v: number) => formatCurrencyCompact(v)}
              tick={{ fill: '#9A9E95', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={58}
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
              formatter={(value) => [formatCurrency(Number(value)), 'Revenue']}
            />
            <Area
              type="monotone"
              dataKey="gross_sales"
              stroke="#526044"
              strokeWidth={2}
              fill="url(#warmSalesGradient)"
              dot={{ r: 2.5, fill: '#526044', stroke: '#FFFFFF', strokeWidth: 1.5 }}
              activeDot={{ r: 4.5, fill: '#7E8F6A', stroke: '#526044', strokeWidth: 2 }}
              animationDuration={800}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
