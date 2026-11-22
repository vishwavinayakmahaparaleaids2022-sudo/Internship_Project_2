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

const WARM_BRAND_COLORS = [
  '#526044', '#7E8F6A', '#A5BAA0', '#C88E72', '#DCD4C5',
  '#6F7A65', '#B58A63', '#8C9A7E', '#96A685', '#BFA992',
];

export default function BrandPerformance() {
  const { data, loading, error, refetch } = useApiData<BrandDemandItem[]>(fetchDemandBrands);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const sorted = [...data].sort((a, b) => b.total_gross_revenue - a.total_gross_revenue);

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] overflow-hidden min-w-0">
      <div className="flex items-center justify-between mb-2">
        <SectionHeader 
          title="Brand Performance" 
          description="Gross sales volume, catalog footprint, and commercial share across 10 portfolio brands" 
        />
        <span className="text-xs text-[#526044] font-semibold bg-[#E8EDE4] border border-[#CAD8C5] px-2.5 py-1 rounded-full shrink-0">
          {sorted.length} Brands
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
              dataKey="brand"
              tick={{ fill: '#333831', fontSize: 11, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              width={90}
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
                const item = props.payload as BrandDemandItem;
                return [
                  <div key="tooltip" className="space-y-1">
                    <p className="font-semibold text-[#333831]">{formatCurrency(Number(value))}</p>
                    <p className="text-xs text-[#787D74]">
                      Share: <span className="text-[#526044] font-semibold">{formatPercent(item.revenue_contribution_pct)}</span>
                    </p>
                    <p className="text-xs text-[#787D74]">
                      Orders: <span className="text-[#333831] font-medium">{formatNumber(item.total_orders)}</span> | Units: <span className="text-[#333831] font-medium">{formatNumber(item.total_units_sold)}</span>
                    </p>
                    <p className="text-xs text-[#787D74]">
                      Catalog SKUs: <span className="text-[#333831] font-medium">{item.sku_count}</span> (Zero Demand: {item.zero_demand_sku_count})
                    </p>
                  </div>,
                  'Revenue',
                ];
              }}
            />
            <Bar dataKey="total_gross_revenue" radius={[0, 4, 4, 0]} maxBarSize={20} isAnimationActive={false}>
              {sorted.map((_, idx) => (
                <Cell key={idx} fill={WARM_BRAND_COLORS[idx % WARM_BRAND_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
