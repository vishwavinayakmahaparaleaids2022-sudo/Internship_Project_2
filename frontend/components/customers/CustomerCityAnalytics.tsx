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
import { MapPin } from 'lucide-react';
import { formatCurrency } from '@/lib/utils/formatting';
import { fetchCustomerCities } from '@/lib/api/customers';
import type { CustomerCityItem } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function CustomerCityAnalytics() {
  const [data, setData] = useState<CustomerCityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'customers' | 'revenue'>('customers');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCustomerCities();
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load metropolitan city analytics');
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
        message={error || 'No metropolitan city data available.'}
        onRetry={loadData}
      />
    );
  }

  const sortedData = [...data].sort((a, b) =>
    sortBy === 'customers'
      ? b.customer_count - a.customer_count
      : b.gross_sales - a.gross_sales
  );

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm">
      <SectionHeader
        title="Geographic Customer Distribution (10 Metropolitan Cities)"
        action={
          <div className="flex items-center gap-1 bg-slate-800/70 p-1 rounded-lg border border-slate-700/60 text-xs">
            <button
              onClick={() => setSortBy('customers')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                sortBy === 'customers'
                  ? 'bg-blue-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              By Customers
            </button>
            <button
              onClick={() => setSortBy('revenue')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                sortBy === 'revenue'
                  ? 'bg-blue-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              By Revenue
            </button>
          </div>
        }
      />
      <p className="text-xs text-slate-400 -mt-2 mb-4">
        Regional performance across tier-1 and tier-2 Indian metropolitan markets
      </p>

      <div className="mt-4 h-72 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={sortedData}
            layout="vertical"
            margin={{ top: 5, right: 20, left: 25, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
            <XAxis
              type="number"
              stroke="#64748b"
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              tickFormatter={(val) =>
                sortBy === 'customers' ? String(val) : `₹${(val / 100000).toFixed(1)}L`
              }
            />
            <YAxis
              type="category"
              dataKey="city"
              stroke="#64748b"
              tick={{ fill: '#cbd5e1', fontSize: 12 }}
              width={85}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload as CustomerCityItem;
                  return (
                    <div className="bg-slate-900 border border-slate-700/80 rounded-lg p-3 shadow-xl text-xs space-y-1">
                      <p className="font-semibold text-slate-100 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-blue-400" />
                        {item.city}
                      </p>
                      <div className="flex justify-between gap-4 text-slate-300">
                        <span>Customers:</span>
                        <span className="font-medium text-slate-100">
                          {item.customer_count} ({((item.customer_count / 750) * 100).toFixed(1)}%)
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 text-slate-300">
                        <span>Gross Revenue:</span>
                        <span className="font-medium text-emerald-400">
                          {formatCurrency(item.gross_sales)}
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
              dataKey={sortBy === 'customers' ? 'customer_count' : 'gross_sales'}
              fill="#38bdf8"
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            >
              {sortedData.map((entry, index) => (
                <Cell
                  key={`cell-${entry.city}`}
                  fill={index === 0 ? '#0ea5e9' : index < 3 ? '#38bdf8' : '#64748b'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4 pt-3 border-t border-slate-800 text-xs">
        {sortedData.slice(0, 5).map((city, idx) => (
          <div
            key={city.city}
            className="p-2 rounded bg-slate-800/40 border border-slate-700/40 text-center"
          >
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
              #{idx + 1} {city.city}
            </span>
            <span className="font-semibold text-slate-200">
              {city.customer_count} cust
            </span>
            <span className="text-[11px] text-emerald-400 block">
              ₹{(city.gross_sales / 100000).toFixed(1)}L
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
