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
import type { BrandDemandItem } from '@/types/api';
import { formatCurrencyCompact, formatCurrency, formatPercent, formatNumber } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchDemandBrands } from '@/lib/api/demand';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const BRAND_COLORS = [
  '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6',
  '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#f43f5e',
];

export default function BrandPerformance() {
  const { data, loading, error, refetch } = useApiData<BrandDemandItem[]>(fetchDemandBrands);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const sorted = [...data].sort((a, b) => b.total_gross_revenue - a.total_gross_revenue);

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 overflow-hidden min-w-0">
      <div className="flex items-center justify-between mb-2">
        <SectionHeader title="Brand Performance (10 Portfolio Brands)" />
        <span className="text-xs text-slate-400 font-medium">
          {sorted.length} Brands Ranked
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-4">
        Gross sales volume, catalog footprint, and commercial share across proprietary and partner brands.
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
              dataKey="brand"
              tick={{ fill: '#cbd5e1', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={85}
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
                const item = props.payload as BrandDemandItem;
                return [
                  <div key="tooltip" className="space-y-1">
                    <p className="font-semibold text-slate-100">{formatCurrency(Number(value))}</p>
                    <p className="text-xs text-slate-400">
                      Share: <span className="text-slate-200 font-medium">{formatPercent(item.revenue_contribution_pct)}</span>
                    </p>
                    <p className="text-xs text-slate-400">
                      Orders: <span className="text-slate-200 font-medium">{formatNumber(item.total_orders)}</span> | Units: <span className="text-slate-200 font-medium">{formatNumber(item.total_units_sold)}</span>
                    </p>
                    <p className="text-xs text-slate-400">
                      Catalog SKUs: <span className="text-slate-200 font-medium">{item.sku_count}</span> (Zero Demand: {item.zero_demand_sku_count})
                    </p>
                  </div>,
                  'Revenue',
                ];
              }}
            />
            <Bar dataKey="total_gross_revenue" radius={[0, 4, 4, 0]} maxBarSize={20} isAnimationActive={false}>
              {sorted.map((_, idx) => (
                <Cell key={idx} fill={BRAND_COLORS[idx % BRAND_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
