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
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils/formatting';
import { fetchCustomerSegments } from '@/lib/api/customers';
import type { CustomerSegmentItem } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const SEGMENT_WARM_COLORS: Record<string, string> = {
  Regular: '#526044', // Deep Olive
  New: '#7E8F6A', // Soft Olive
  Occasional: '#CAD8C5', // Eucalyptus
  Premium: '#DCD4C5', // Warm Sand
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

  const sortedData = [...data].sort((a, b) =>
    metric === 'customers'
      ? b.customer_count - a.customer_count
      : b.gross_sales - a.gross_sales
  );

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] overflow-hidden min-w-0 flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
          <SectionHeader
            title="Catalog Segment Distribution"
            description="Native dataset customer classification across 4 commercial profile categories"
          />
          <div className="flex items-center gap-1 bg-[#F7F6F0] p-1 rounded-lg border border-[#EAE6DC] self-start sm:self-auto shrink-0">
            <button
              onClick={() => setMetric('customers')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                metric === 'customers'
                  ? 'bg-[#526044] text-white shadow-xs'
                  : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
              }`}
            >
              Accounts
            </button>
            <button
              onClick={() => setMetric('sales')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                metric === 'sales'
                  ? 'bg-[#526044] text-white shadow-xs'
                  : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
              }`}
            >
              Revenue
            </button>
          </div>
        </div>

        <div className="h-64 mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={sortedData}
              layout="vertical"
              margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#EAE5DB" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(v: number) =>
                  metric === 'customers' ? formatNumber(v) : `₹${(v / 100000).toFixed(1)}L`
                }
                tick={{ fill: '#787D74', fontSize: 11 }}
                axisLine={{ stroke: '#E2DDD2' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="customer_segment"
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
                formatter={(val, _name, props) => {
                  const item = props.payload as CustomerSegmentItem;
                  const pct = (item.customer_count / 750) * 100;
                  return [
                    <div key="seg-tooltip" className="space-y-1">
                      <p className="font-semibold text-[#333831]">{item.customer_segment} Segment</p>
                      <p className="text-xs text-[#787D74]">
                        Accounts: <span className="font-medium text-[#333831]">{item.customer_count}</span> ({formatPercent(pct)})
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Revenue: <span className="font-semibold text-[#526044]">{formatCurrency(item.gross_sales)}</span>
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Avg Basket: <span className="font-mono text-[#526044]">{formatCurrency(item.average_order_amount)}</span>
                      </p>
                    </div>,
                    metric === 'customers' ? 'Accounts' : 'Revenue',
                  ];
                }}
              />
              <Bar
                dataKey={metric === 'customers' ? 'customer_count' : 'gross_sales'}
                radius={[0, 4, 4, 0]}
                maxBarSize={22}
                isAnimationActive={false}
              >
                {sortedData.map((entry) => (
                  <Cell
                    key={entry.customer_segment}
                    fill={SEGMENT_WARM_COLORS[entry.customer_segment] || '#7E8F6A'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 pt-3 mt-3 border-t border-[#EDE8DF] text-center text-xs">
        {sortedData.map((s) => {
          const pct = (s.customer_count / 750) * 100;
          return (
            <div key={s.customer_segment} className="p-2 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
              <p className="text-[10px] text-[#787D74] font-medium truncate uppercase">{s.customer_segment}</p>
              <p className="text-xs font-bold text-[#333831] mt-0.5">{s.customer_count} accts</p>
              <p className="text-[10px] text-[#526044] font-medium">{formatPercent(pct)}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
