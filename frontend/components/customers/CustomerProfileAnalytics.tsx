'use client';

import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils/formatting';
import { fetchCustomerProfiles } from '@/lib/api/customers';
import type { CustomerProfileItem } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const PROFILE_WARM_COLORS: Record<string, { color: string; label: string; desc: string }> = {
  Mature: {
    color: '#526044', // Deep Olive
    label: 'Mature Customers',
    desc: 'Senior demographic (47.6%)',
  },
  Adult: {
    color: '#7E8F6A', // Soft Olive
    label: 'Adult Customers',
    desc: 'Prime demographic (35.6%)',
  },
  'Young Adult': {
    color: '#CAD8C5', // Eucalyptus
    label: 'Young Adult Customers',
    desc: 'Youth demographic (16.8%)',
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

  const chartData = data.map((p) => ({
    name: p.customer_profile,
    value: p.customer_count,
    sales: p.gross_sales,
    percentage: p.percentage,
    aov: p.average_order_amount,
    color: PROFILE_WARM_COLORS[p.customer_profile]?.color || '#7E8F6A',
  }));

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] overflow-hidden min-w-0 flex flex-col justify-between h-full">
      <div>
        <SectionHeader
          title="Life-Stage Demographics"
          description="Customer age distribution across Mature, Adult, and Young Adult profiles"
        />

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center mt-3">
          <div className="sm:col-span-6 h-56 relative">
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
                      key={entry.name}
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
                    const item = props.payload as (typeof chartData)[0];
                    return [
                      <div key="prof-tooltip" className="space-y-1">
                        <p className="font-semibold text-[#333831]">{item.name}</p>
                        <p className="text-xs text-[#787D74]">
                          Accounts: <span className="font-medium text-[#333831]">{formatNumber(Number(val))}</span> ({formatPercent(item.percentage)})
                        </p>
                        <p className="text-xs text-[#787D74]">
                          Revenue: <span className="font-semibold text-[#526044]">{formatCurrency(item.sales)}</span>
                        </p>
                        <p className="text-xs text-[#787D74]">
                          Avg Basket: <span className="font-mono text-[#526044]">{formatCurrency(item.aov)}</span>
                        </p>
                      </div>,
                      'Accounts',
                    ];
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="sm:col-span-6 space-y-2">
            {data.map((p) => {
              const meta = PROFILE_WARM_COLORS[p.customer_profile] || {
                color: '#7E8F6A',
                label: p.customer_profile,
                desc: '',
              };
              return (
                <div key={p.customer_profile} className="p-3 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: meta.color }} />
                      <span className="text-xs font-bold text-[#333831]">{p.customer_profile}</span>
                    </div>
                    <span className="text-xs font-bold text-[#526044]">{formatPercent(p.percentage)}</span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] text-[#787D74] mt-1">
                    <span>{p.customer_count} accounts</span>
                    <span className="font-mono">{formatCurrency(p.gross_sales)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-[#EDE8DF] flex items-center justify-between text-xs text-[#787D74]">
        <span>3 Core Demographic Bands</span>
        <span className="font-semibold text-[#526044]">47.6% Mature Lead</span>
      </div>
    </div>
  );
}
