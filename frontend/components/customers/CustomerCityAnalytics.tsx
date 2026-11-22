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
import { formatCurrency, formatNumber } from '@/lib/utils/formatting';
import { fetchCustomerCities } from '@/lib/api/customers';
import type { CustomerCityItem } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const WARM_CITY_PALETTE = [
  '#526044', '#607050', '#6F7F5C', '#7E8F6A', '#8D9F77',
  '#9BAF85', '#A5BAA0', '#B4C5AF', '#C4D0BE', '#D3DC CD',
];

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
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] overflow-hidden min-w-0 flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
          <SectionHeader
            title="Metropolitan City Distribution"
            description="Regional customer penetration across 10 primary Indian metropolitan markets"
          />
          <div className="flex items-center gap-1 bg-[#F7F6F0] p-1 rounded-lg border border-[#EAE6DC] self-start sm:self-auto shrink-0">
            <button
              onClick={() => setSortBy('customers')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                sortBy === 'customers'
                  ? 'bg-[#526044] text-white shadow-xs'
                  : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
              }`}
            >
              By Customers
            </button>
            <button
              onClick={() => setSortBy('revenue')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                sortBy === 'revenue'
                  ? 'bg-[#526044] text-white shadow-xs'
                  : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
              }`}
            >
              By Revenue
            </button>
          </div>
        </div>

        <div className="h-72 w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={sortedData}
              layout="vertical"
              margin={{ top: 5, right: 20, left: 15, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#EAE5DB" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fill: '#787D74', fontSize: 11 }}
                axisLine={{ stroke: '#E2DDD2' }}
                tickLine={false}
                tickFormatter={(val) =>
                  sortBy === 'customers' ? String(val) : `₹${(val / 100000).toFixed(1)}L`
                }
              />
              <YAxis
                type="category"
                dataKey="city"
                tick={{ fill: '#333831', fontSize: 11, fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
                width={85}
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
                formatter={(_val, _name, props) => {
                  const item = props.payload as CustomerCityItem;
                  return [
                    <div key="city-tooltip" className="space-y-1">
                      <p className="font-semibold text-[#333831] flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#526044]" />
                        {item.city}
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Customers: <span className="font-semibold text-[#333831]">{item.customer_count}</span> ({((item.customer_count / 750) * 100).toFixed(1)}%)
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Gross Revenue: <span className="font-semibold text-[#526044]">{formatCurrency(item.gross_sales)}</span>
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Avg Order Value: <span className="font-mono text-[#526044]">{formatCurrency(item.average_order_value)}</span>
                      </p>
                    </div>,
                    sortBy === 'customers' ? 'Customers' : 'Revenue',
                  ];
                }}
              />
              <Bar
                dataKey={sortBy === 'customers' ? 'customer_count' : 'gross_sales'}
                radius={[0, 4, 4, 0]}
                maxBarSize={20}
                isAnimationActive={false}
              >
                {sortedData.map((_entry, index) => (
                  <Cell
                    key={`cell-${_entry.city}`}
                    fill={WARM_CITY_PALETTE[index % WARM_CITY_PALETTE.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4 pt-3 border-t border-[#EDE8DF] text-xs">
        {sortedData.slice(0, 5).map((city, idx) => (
          <div
            key={city.city}
            className="p-2.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC] text-center"
          >
            <span className="text-[10px] text-[#787D74] font-medium uppercase tracking-wider block">
              #{idx + 1} {city.city}
            </span>
            <span className="font-bold text-[#333831] block mt-0.5">
              {city.customer_count} accounts
            </span>
            <span className="text-[11px] text-[#526044] font-semibold block mt-0.5">
              ₹{(city.gross_sales / 100000).toFixed(1)}L
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
