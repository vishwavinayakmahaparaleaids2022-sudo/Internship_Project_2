'use client';

import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCurrency } from '@/lib/utils/formatting';
import { fetchCustomerProfiles } from '@/lib/api/customers';
import type { CustomerProfileItem } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const PROFILE_COLORS: Record<string, { color: string; label: string; desc: string }> = {
  Mature: {
    color: '#06b6d4', // cyan-500
    label: 'Mature Customers',
    desc: 'Senior & experienced demographic (47.6%)',
  },
  Adult: {
    color: '#3b82f6', // blue-500
    label: 'Adult Customers',
    desc: 'Prime working-age demographic (35.6%)',
  },
  'Young Adult': {
    color: '#ec4899', // pink-500
    label: 'Young Adult Customers',
    desc: 'Youth & student demographic (16.8%)',
  },
};

export default function CustomerProfileAnalytics() {
  const [data, setData] = useState<CustomerProfileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCustomerProfiles();
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load customer profile analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return <ChartSkeleton />;
  }

  if (error || data.length === 0) {
    return (
      <ErrorState
        message={error || 'No customer profile data available.'}
        onRetry={loadData}
      />
    );
  }

  const totalRevenue = data.reduce((acc, curr) => acc + curr.gross_sales, 0);

  const chartData = data.map((item) => ({
    name: item.customer_profile,
    value: item.customer_count,
    grossSales: item.gross_sales,
    percentage: item.percentage,
    aov: item.average_order_amount,
    color: PROFILE_COLORS[item.customer_profile]?.color || '#3b82f6',
  }));

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm">
      <SectionHeader
        title="Customer Profile & Life-Stage Demographics"
      />
      <p className="text-xs text-slate-400 -mt-2 mb-4">
        Life-stage proxy distribution across Mature, Adult, and Young Adult cohorts
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4 items-center">
        {/* Left: Donut Chart */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center min-w-0">
          <div className="h-60 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                  isAnimationActive={false}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={`cell-${entry.name}`}
                      fill={entry.color}
                      stroke="#0f172a"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      return (
                        <div className="bg-slate-900 border border-slate-700/80 rounded-lg p-3 shadow-xl text-xs space-y-1">
                          <p className="font-semibold text-slate-100">{item.name}</p>
                          <div className="flex justify-between gap-4 text-slate-300">
                            <span>Customers:</span>
                            <span className="font-medium text-slate-100">
                              {item.value} ({item.percentage}%)
                            </span>
                          </div>
                          <div className="flex justify-between gap-4 text-slate-300">
                            <span>Revenue:</span>
                            <span className="font-medium text-emerald-400">
                              {formatCurrency(item.grossSales)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-4 text-slate-300">
                            <span>AOV:</span>
                            <span className="font-medium text-cyan-400">
                              {formatCurrency(item.aov)}
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs uppercase tracking-wider text-slate-400">Dominant</span>
              <span className="text-base font-bold text-slate-100">Mature</span>
              <span className="text-[11px] text-cyan-400">357 Accounts (47.6%)</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-1 text-xs">
            {chartData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-1.5 text-slate-300">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span>{entry.name}</span>
                <span className="text-slate-400">({entry.percentage}%)</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Cohort Cards */}
        <div className="lg:col-span-7 flex flex-col gap-2.5 min-w-0">
          {data.map((item) => {
            const conf = PROFILE_COLORS[item.customer_profile] || {
              color: '#3b82f6',
              label: item.customer_profile,
              desc: '',
            };
            const revShare = ((item.gross_sales / totalRevenue) * 100).toFixed(1);

            return (
              <div
                key={item.customer_profile}
                className="p-3.5 bg-slate-800/40 border border-slate-700/60 rounded-lg text-xs"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: conf.color }}
                    />
                    <div>
                      <h4 className="font-semibold text-slate-100">{conf.label}</h4>
                      <p className="text-[11px] text-slate-400">{conf.desc}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-slate-100">{item.customer_count} cust</span>
                    <span className="block text-[11px] text-slate-400">
                      {item.percentage}% of total base
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Gross Revenue</span>
                    <span className="font-medium text-emerald-400">
                      {formatCurrency(item.gross_sales)} ({revShare}%)
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Average Order Value</span>
                    <span className="font-medium text-cyan-400">
                      {formatCurrency(item.average_order_amount)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
