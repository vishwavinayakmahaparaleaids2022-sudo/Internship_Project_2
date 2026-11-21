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
import { formatCurrency } from '@/lib/utils/formatting';
import { fetchCustomerSegments } from '@/lib/api/customers';
import type { CustomerSegmentItem } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const SEGMENT_COLORS: Record<string, string> = {
  Regular: '#3b82f6', // blue
  New: '#10b981', // emerald
  Occasional: '#f59e0b', // amber
  Premium: '#8b5cf6', // purple
};

export default function CustomerCatalogSegments() {
  const [data, setData] = useState<CustomerSegmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<'customers' | 'sales'>('customers');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCustomerSegments();
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load catalog customer segments');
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
        message={error || 'No segment data available.'}
        onRetry={loadData}
      />
    );
  }

  const totalCustomers = data.reduce((acc, curr) => acc + curr.customer_count, 0);
  const totalSales = data.reduce((acc, curr) => acc + curr.gross_sales, 0);

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm">
      <SectionHeader
        title="Catalog Customer Segments"
        action={
          <div className="flex items-center gap-1 bg-slate-800/70 p-1 rounded-lg border border-slate-700/60 text-xs">
            <button
              onClick={() => setMetric('customers')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                metric === 'customers'
                  ? 'bg-blue-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Customer Count
            </button>
            <button
              onClick={() => setMetric('sales')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                metric === 'sales'
                  ? 'bg-blue-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Gross Sales (₹)
            </button>
          </div>
        }
      />
      <p className="text-xs text-slate-400 -mt-2 mb-4">
        Distribution across dataset classifications (Regular, New, Occasional, Premium)
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4 items-center">
        {/* Left: Bar Chart */}
        <div className="lg:col-span-7 h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="customer_segment"
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={{ stroke: '#334155' }}
              />
              <YAxis
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: '#334155' }}
                tickFormatter={(val) =>
                  metric === 'customers' ? String(val) : `₹${(val / 100000).toFixed(1)}L`
                }
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload as CustomerSegmentItem;
                    return (
                      <div className="bg-slate-900 border border-slate-700 rounded-lg p-3 shadow-xl text-xs space-y-1">
                        <p className="font-semibold text-slate-100">{item.customer_segment}</p>
                        <div className="flex justify-between gap-4 text-slate-300">
                          <span>Customers:</span>
                          <span className="font-medium text-slate-100">
                            {item.customer_count} ({((item.customer_count / totalCustomers) * 100).toFixed(1)}%)
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 text-slate-300">
                          <span>Gross Revenue:</span>
                          <span className="font-medium text-emerald-400">
                            {formatCurrency(item.gross_sales)} ({((item.gross_sales / totalSales) * 100).toFixed(1)}%)
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 text-slate-300">
                          <span>Average Order Amount:</span>
                          <span className="font-medium text-cyan-400">
                            {formatCurrency(item.average_order_amount)}
                          </span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar
                dataKey={metric === 'customers' ? 'customer_count' : 'gross_sales'}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              >
                {data.map((entry) => (
                  <Cell
                    key={`cell-${entry.customer_segment}`}
                    fill={SEGMENT_COLORS[entry.customer_segment] || '#3b82f6'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Right: Segment Metric Cards */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-2.5 min-w-0">
          {data.map((seg) => {
            const color = SEGMENT_COLORS[seg.customer_segment] || '#3b82f6';
            const share = ((seg.customer_count / totalCustomers) * 100).toFixed(1);
            return (
              <div
                key={seg.customer_segment}
                className="p-3 bg-slate-800/40 border border-slate-700/60 rounded-lg text-xs"
              >
                <div className="flex items-center gap-1.5 mb-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="font-semibold text-slate-200 truncate">
                    {seg.customer_segment}
                  </span>
                </div>
                <div className="space-y-0.5 text-slate-400">
                  <div className="flex justify-between text-slate-300">
                    <span>Customers:</span>
                    <span className="font-medium text-slate-100">
                      {seg.customer_count} ({share}%)
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Revenue:</span>
                    <span className="font-medium text-emerald-400">
                      {formatCurrency(seg.gross_sales)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>AOV:</span>
                    <span className="font-medium text-cyan-400">
                      {formatCurrency(seg.average_order_amount)}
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
