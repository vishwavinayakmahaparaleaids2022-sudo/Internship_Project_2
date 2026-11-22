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
import { formatCurrency, formatNumber } from '@/lib/utils/formatting';
import { fetchCustomerSportAffinities } from '@/lib/api/customers';
import type { CustomerSportAffinityItem } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const WARM_AFFINITY_PALETTE = [
  '#526044', '#5E6D54', '#6A7C64', '#768B74', '#7E8F6A',
  '#8B9B78', '#98A886', '#A5BAA0', '#B2C4AD', '#BFCEBB',
  '#CCC6B8', '#D8D0C5', '#DCD4C5', '#C4BAA9', '#B58A63',
];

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
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] overflow-hidden min-w-0 flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
          <SectionHeader
            title="Customer Sport Category Preferences"
            description="Ranked demand preferences across 15 Decathlon sporting disciplines"
          />
          <div className="flex items-center gap-1 bg-[#F7F6F0] p-1 rounded-lg border border-[#EAE6DC] self-start sm:self-auto shrink-0">
            <button
              onClick={() => setViewMetric('customers')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                viewMetric === 'customers'
                  ? 'bg-[#526044] text-white shadow-xs'
                  : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
              }`}
            >
              Customers
            </button>
            <button
              onClick={() => setViewMetric('units')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                viewMetric === 'units'
                  ? 'bg-[#526044] text-white shadow-xs'
                  : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
              }`}
            >
              Units
            </button>
            <button
              onClick={() => setViewMetric('revenue')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                viewMetric === 'revenue'
                  ? 'bg-[#526044] text-white shadow-xs'
                  : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
              }`}
            >
              Revenue
            </button>
          </div>
        </div>

        <div className="h-72 w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 5, right: 20, left: 15, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#EAE5DB" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fill: '#787D74', fontSize: 11 }}
                axisLine={{ stroke: '#E2DDD2' }}
                tickLine={false}
                tickFormatter={(val) => {
                  if (viewMetric === 'revenue') return `₹${(val / 100000).toFixed(1)}L`;
                  return String(val);
                }}
              />
              <YAxis
                type="category"
                dataKey="sport_category"
                tick={{ fill: '#333831', fontSize: 11, fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
                width={90}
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
                  const item = props.payload as CustomerSportAffinityItem;
                  return [
                    <div key="sport-tooltip" className="space-y-1">
                      <p className="font-semibold text-[#333831] flex items-center gap-1.5">
                        <Dumbbell className="w-3.5 h-3.5 text-[#526044]" />
                        {item.sport_category}
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Unique Customers: <span className="font-semibold text-[#333831]">{item.customer_count}</span> ({item.customer_share_pct}%)
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Units Sold: <span className="font-medium text-[#333831]">{formatNumber(item.total_units)}</span>
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Gross Revenue: <span className="font-semibold text-[#526044]">{formatCurrency(item.total_revenue)}</span>
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Avg Basket: <span className="font-mono text-[#526044]">{formatCurrency(item.average_order_value)}</span>
                      </p>
                    </div>,
                    viewMetric === 'customers' ? 'Customers' : viewMetric === 'units' ? 'Units' : 'Revenue',
                  ];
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
                maxBarSize={18}
                isAnimationActive={false}
              >
                {data.map((_entry, index) => (
                  <Cell
                    key={`cell-${_entry.sport_category}`}
                    fill={WARM_AFFINITY_PALETTE[index % WARM_AFFINITY_PALETTE.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="pt-3 border-t border-[#EDE8DF] flex items-center justify-between text-xs text-[#787D74]">
        <span>Coverage: 15 Sport Categories</span>
        <span className="font-semibold text-[#526044]">Yoga & Running Lead</span>
      </div>
    </div>
  );
}
