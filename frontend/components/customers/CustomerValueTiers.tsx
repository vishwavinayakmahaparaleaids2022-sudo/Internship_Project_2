'use client';

import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Crown, Sparkles, ShoppingCart, Info } from 'lucide-react';
import { formatCurrency, formatPercent } from '@/lib/utils/formatting';
import { fetchCustomerValueTiers } from '@/lib/api/customers';
import type { CustomerValueTiersResponse, CustomerValueTierItem } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const TIER_CONFIG: Record<
  string,
  { color: string; bg: string; border: string; text: string; icon: typeof Crown }
> = {
  vip: {
    color: '#526044', // Deep Olive
    bg: 'bg-[#E8EDE4]',
    border: 'border-[#CAD8C5]',
    text: 'text-[#526044]',
    icon: Crown,
  },
  mid: {
    color: '#7E8F6A', // Soft Olive
    bg: 'bg-[#F4F6F1]',
    border: 'border-[#CAD8C5]',
    text: 'text-[#7E8F6A]',
    icon: Sparkles,
  },
  core: {
    color: '#DCD4C5', // Warm Sand
    bg: 'bg-[#FAF8F5]',
    border: 'border-[#E2DDD2]',
    text: 'text-[#787D74]',
    icon: ShoppingCart,
  },
};

export default function CustomerValueTiers() {
  const [data, setData] = useState<CustomerValueTiersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTier, setActiveTier] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCustomerValueTiers();
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load customer value tiers');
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

  if (error || !data) {
    return (
      <ErrorState
        message={error || 'Failed to retrieve empirical spend tier segmentation.'}
        onRetry={loadData}
      />
    );
  }

  const chartData = data.tiers.map((t) => ({
    name: t.tier_label,
    value: t.total_revenue,
    count: t.customer_count,
    customerPct: t.customer_percentage,
    revenuePct: t.revenue_percentage,
    avgSpend: t.average_spend,
    color: TIER_CONFIG[t.tier_id]?.color || '#94a3b8',
    tier_id: t.tier_id,
  }));

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)]">
      <SectionHeader
        title="Empirical Customer Spend Tiers (Pareto Analysis)"
        description="Empirical spend stratification derived from single-order spend percentiles (Top 20%, Next 50%, Lower 30%)"
        action={
          <div className="flex items-center gap-1.5 text-xs text-[#526044] bg-[#E8EDE4] px-3 py-1 rounded-full border border-[#CAD8C5] font-medium">
            <Info className="w-3.5 h-3.5" />
            <span>Deterministic Thresholds</span>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center mt-4">
        {/* Donut Chart */}
        <div className="lg:col-span-5 h-64 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={95}
                paddingAngle={4}
                isAnimationActive={false}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={entry.tier_id}
                    fill={entry.color}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    className="cursor-pointer transition-opacity"
                    opacity={activeTier && activeTier !== entry.tier_id ? 0.4 : 1}
                    onMouseEnter={() => setActiveTier(entry.tier_id)}
                    onMouseLeave={() => setActiveTier(null)}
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
                  const item = (props.payload as (typeof chartData)[0]);
                  return [
                    <div key="tier-tooltip" className="space-y-1">
                      <p className="font-semibold text-[#333831]">{formatCurrency(Number(val))}</p>
                      <p className="text-xs text-[#787D74]">
                        Revenue Share: <span className="font-semibold text-[#526044]">{formatPercent(item.revenuePct)}</span>
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Customers: <span className="font-medium text-[#333831]">{item.count}</span> ({formatPercent(item.customerPct)})
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Mean Basket: <span className="font-mono text-[#526044]">{formatCurrency(item.avgSpend)}</span>
                      </p>
                    </div>,
                    'Revenue',
                  ];
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xs font-medium text-[#787D74] uppercase tracking-wider">Total Revenue</span>
            <span className="text-lg font-bold text-[#333831]">
              {formatCurrency(data.total_revenue)}
            </span>
          </div>
        </div>

        {/* Tier Cards Grid */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {data.tiers.map((t) => {
            const conf = TIER_CONFIG[t.tier_id] || TIER_CONFIG.core;
            const Icon = conf.icon;
            const isHovered = activeTier === t.tier_id;

            return (
              <div
                key={t.tier_id}
                onMouseEnter={() => setActiveTier(t.tier_id)}
                onMouseLeave={() => setActiveTier(null)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  isHovered
                    ? `${conf.bg} border-[#CAD8C5] shadow-xs`
                    : 'bg-[#F7F6F0] border-[#EAE6DC] hover:border-[#CAD8C5]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <div className={`p-1.5 rounded-md bg-white border border-[#E2DDD2] ${conf.text}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold text-[#333831]">{t.tier_label}</span>
                  </div>
                  <span className="text-[10px] text-[#787D74] font-medium uppercase tracking-wider">
                    {t.customer_count} ({formatPercent(t.customer_percentage)})
                  </span>
                </div>

                <div className="mt-2 space-y-1">
                  <div className="flex justify-between items-baseline">
                    <span className="text-[11px] text-[#787D74]">Revenue:</span>
                    <span className="text-xs font-bold text-[#526044]">{formatCurrency(t.total_revenue)}</span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-[11px] text-[#787D74]">Rev Share:</span>
                    <span className="text-xs font-semibold text-[#333831]">{formatPercent(t.revenue_percentage)}</span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-[11px] text-[#787D74]">Avg Basket:</span>
                    <span className="text-xs font-medium text-[#787D74] font-mono">{formatCurrency(t.average_spend)}</span>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#EDE8DF] text-[10px] text-[#787D74]">
                  <span>Threshold: </span>
                  <span className="font-semibold text-[#333831]">{t.threshold_description}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
