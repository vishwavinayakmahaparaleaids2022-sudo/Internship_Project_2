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

const ABC_COLORS = {
  A: '#3b82f6', // Blue (80% revenue drivers)
  B: '#10b981', // Emerald (15% contributors)
  C: '#8b5cf6', // Purple (5% long-tail)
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
      color: ABC_COLORS.A,
    },
    {
      name: 'Class B (Next ~15% Rev)',
      key: 'B' as const,
      value: data.classes.B.total_revenue,
      item: data.classes.B,
      color: ABC_COLORS.B,
    },
    {
      name: 'Class C (Remaining ~5% Rev)',
      key: 'C' as const,
      value: data.classes.C.total_revenue,
      item: data.classes.C,
      color: ABC_COLORS.C,
    },
  ];

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 overflow-hidden min-w-0 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-2">
          <SectionHeader title="Pareto ABC Classification (80/15/5)" />
          <span className="text-xs text-slate-400 font-medium">750 SKUs Analyzed</span>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Revenue concentration across catalog inventory. Top 28.8% of SKUs generate 80.1% of revenue.
        </p>

        <div className="h-48 mb-4">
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
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(val, _name, props) => {
                  const item = (props.payload as (typeof chartData)[0]).item;
                  return [
                    <div key="abc-tooltip" className="space-y-1">
                      <p className="font-semibold text-slate-100">{formatCurrency(Number(val))}</p>
                      <p className="text-xs text-slate-300">
                        Revenue Share: <span className="font-medium text-emerald-400">{formatPercent(item.revenue_percentage)}</span>
                      </p>
                      <p className="text-xs text-slate-300">
                        SKUs: <span className="font-medium">{formatNumber(item.sku_count)}</span> ({formatPercent(item.sku_percentage)})
                      </p>
                      <p className="text-xs text-slate-300">
                        Units Sold: <span className="font-medium">{formatNumber(item.total_units_sold)}</span>
                      </p>
                    </div>,
                    item.class,
                  ];
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ABC Breakdown Strip */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-700/40 text-center">
        {(['A', 'B', 'C'] as const).map((cKey) => {
          const item = data.classes[cKey];
          const color = ABC_COLORS[cKey];
          return (
            <div key={cKey} className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-xs font-bold text-slate-200">Class {item.class}</span>
              </div>
              <p className="text-sm font-semibold text-slate-100">{formatPercent(item.revenue_percentage)}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {formatNumber(item.sku_count)} SKUs ({formatPercent(item.sku_percentage)})
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {formatCurrency(item.total_revenue)}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
