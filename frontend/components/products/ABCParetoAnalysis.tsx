'use client';

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import type { ABCAnalysisResponse } from '@/types/api';
import { formatCurrency, formatPercent, formatNumber } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchABCAnalysis } from '@/lib/api/demand';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const ABC_WARM_COLORS = {
  A: '#526044', // Deep Olive (Top 80% revenue drivers)
  B: '#7E8F6A', // Soft Olive (Next 15% contributors)
  C: '#DCD4C5', // Warm Sand (Remaining 5% long-tail)
};

export default function ABCParetoAnalysis() {
  const { data, loading, error, refetch } = useApiData<ABCAnalysisResponse>(fetchABCAnalysis);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  const chartData = [
    {
      name: 'Class A (Top ~80% Rev)',
      key: 'A' as const,
      value: data.classes.A.total_revenue,
      item: data.classes.A,
      color: ABC_WARM_COLORS.A,
    },
    {
      name: 'Class B (Next ~15% Rev)',
      key: 'B' as const,
      value: data.classes.B.total_revenue,
      item: data.classes.B,
      color: ABC_WARM_COLORS.B,
    },
    {
      name: 'Class C (Remaining ~5% Rev)',
      key: 'C' as const,
      value: data.classes.C.total_revenue,
      item: data.classes.C,
      color: ABC_WARM_COLORS.C,
    },
  ];

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] overflow-hidden min-w-0 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-2">
          <SectionHeader 
            title="Pareto ABC Classification (80/15/5)" 
            description="Revenue concentration across catalog inventory. Top 28.8% of SKUs generate 80.1% of revenue." 
          />
          <span className="text-xs text-[#526044] font-semibold bg-[#E8EDE4] border border-[#CAD8C5] px-2.5 py-1 rounded-full shrink-0">
            750 SKUs
          </span>
        </div>

        <div className="h-48 my-3">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={4}
                isAnimationActive={false}
              >
                {chartData.map((entry) => (
                  <Cell 
                    key={entry.key} 
                    fill={entry.color} 
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2DDD2',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(51, 56, 49, 0.08)',
                  color: '#333831',
                }}
                formatter={(val, _name, props) => {
                  const item = (props.payload as (typeof chartData)[0]).item;
                  return [
                    <div key="abc-tooltip" className="space-y-1">
                      <p className="font-semibold text-[#333831]">{formatCurrency(Number(val))}</p>
                      <p className="text-xs text-[#787D74]">
                        Revenue Share: <span className="font-semibold text-[#526044]">{formatPercent(item.revenue_percentage)}</span>
                      </p>
                      <p className="text-xs text-[#787D74]">
                        SKUs: <span className="font-medium text-[#333831]">{formatNumber(item.sku_count)}</span> ({formatPercent(item.sku_percentage)})
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Units Sold: <span className="font-medium text-[#333831]">{formatNumber(item.total_units_sold)}</span>
                      </p>
                    </div>,
                    'Revenue',
                  ];
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ABC Class Cards */}
      <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-[#EDE8DF]">
        {chartData.map((c) => (
          <div key={c.key} className="p-3 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC] text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
              <span className="text-xs font-bold text-[#333831]">Class {c.key}</span>
            </div>
            <p className="text-xs font-semibold text-[#526044]">{formatPercent(c.item.revenue_percentage)}</p>
            <p className="text-[10px] text-[#787D74] mt-0.5">
              {c.item.sku_count} SKUs ({formatPercent(c.item.sku_percentage)})
            </p>
            <p className="text-[10px] text-[#787D74] mt-0.5 font-mono">{formatCurrency(c.item.total_revenue)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
