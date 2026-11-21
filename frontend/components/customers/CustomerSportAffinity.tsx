'use client';

import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Dumbbell } from 'lucide-react';
import { formatCurrency } from '@/lib/utils/formatting';
import { fetchCustomerSportAffinities } from '@/lib/api/customers';
import type { CustomerSportAffinityItem } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function CustomerSportAffinity() {
  const [data, setData] = useState<CustomerSportAffinityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMetric, setViewMetric] = useState<'customers' | 'units' | 'revenue'>('customers');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCustomerSportAffinities();
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load sport affinity analytics');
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
        message={error || 'No sport affinity data available.'}
        onRetry={loadData}
      />
    );
  }

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm">
      <SectionHeader
        title="Customer Sport Category Preferences"
        action={
          <div className="flex items-center gap-1 bg-slate-800/70 p-1 rounded-lg border border-slate-700/60 text-xs">
            <button
              onClick={() => setViewMetric('customers')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                viewMetric === 'customers'
                  ? 'bg-blue-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Customers
            </button>
            <button
              onClick={() => setViewMetric('units')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                viewMetric === 'units'
                  ? 'bg-blue-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Units Sold
            </button>
            <button
              onClick={() => setViewMetric('revenue')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                viewMetric === 'revenue'
                  ? 'bg-blue-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Gross Revenue
            </button>
          </div>
        }
      />
      <p className="text-xs text-slate-400 -mt-2 mb-4">
        Ranked demand preferences across 15 Decathlon sporting disciplines
      </p>

      <div className="mt-4 h-96 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 5, right: 20, left: 25, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
            <XAxis
              type="number"
              stroke="#64748b"
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              tickFormatter={(val) => {
                if (viewMetric === 'revenue') return `₹${(val / 100000).toFixed(1)}L`;
                return String(val);
              }}
            />
            <YAxis
              type="category"
              dataKey="sport_category"
              stroke="#64748b"
              tick={{ fill: '#cbd5e1', fontSize: 11 }}
              width={90}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload as CustomerSportAffinityItem;
                  return (
                    <div className="bg-slate-900 border border-slate-700/80 rounded-lg p-3 shadow-xl text-xs space-y-1">
                      <p className="font-semibold text-slate-100 flex items-center gap-1.5">
                        <Dumbbell className="w-3.5 h-3.5 text-cyan-400" />
                        {item.sport_category}
                      </p>
                      <div className="flex justify-between gap-4 text-slate-300">
                        <span>Unique Customers:</span>
                        <span className="font-medium text-slate-100">
                          {item.customer_count} ({item.customer_share_pct}%)
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 text-slate-300">
                        <span>Units Sold:</span>
                        <span className="font-medium text-slate-100">{item.total_units} units</span>
                      </div>
                      <div className="flex justify-between gap-4 text-slate-300">
                        <span>Gross Revenue:</span>
                        <span className="font-medium text-emerald-400">
                          {formatCurrency(item.total_revenue)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 text-slate-300">
                        <span>Average Order Value:</span>
                        <span className="font-medium text-cyan-400">
                          {formatCurrency(item.average_order_value)}
                        </span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar
              dataKey={
                viewMetric === 'customers'
                  ? 'customer_count'
                  : viewMetric === 'units'
                  ? 'total_units'
                  : 'total_revenue'
              }
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${entry.sport_category}`}
                  fill={index === 0 ? '#10b981' : index < 3 ? '#34d399' : '#38bdf8'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
