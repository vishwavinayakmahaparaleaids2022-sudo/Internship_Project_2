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
    color: '#f59e0b',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    text: 'text-amber-400',
    icon: Crown,
  },
  mid: {
    color: '#38bdf8',
    bg: 'bg-sky-500/10',
    border: 'border-sky-500/30',
    text: 'text-sky-400',
    icon: Sparkles,
  },
  core: {
    color: '#a78bfa',
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/30',
    text: 'text-purple-400',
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
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm">
      <SectionHeader
        title="Empirical Customer Spend Tiers (Pareto Analysis)"
        action={
          <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-800/60 px-2.5 py-1 rounded-md border border-slate-700/50">
            <Info className="w-3.5 h-3.5 text-cyan-400" />
            <span>Deterministic Thresholds</span>
          </div>
        }
      />
      <p className="text-xs text-slate-400 -mt-2 mb-4">
        Empirical spend stratification derived from single-order spend percentiles (Top 20%, Next 50%, Lower 30%)
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4 items-center">
        {/* Left: Donut Chart */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center min-w-0">
          <div className="h-64 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={68}
                  outerRadius={95}
                  paddingAngle={4}
                  dataKey="value"
                  isAnimationActive={false}
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      stroke="#0f172a"
                      strokeWidth={2}
                      className="transition-opacity hover:opacity-80 cursor-pointer"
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
                          <div className="flex items-center justify-between gap-4 text-slate-300">
                            <span>Customers:</span>
                            <span className="font-medium text-slate-100">
                              {item.count} ({item.customerPct}%)
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-slate-300">
                            <span>Gross Revenue:</span>
                            <span className="font-medium text-emerald-400">
                              {formatCurrency(item.value)} ({item.revenuePct}%)
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-slate-300">
                            <span>Average Spend:</span>
                            <span className="font-medium text-cyan-400">
                              {formatCurrency(item.avgSpend)}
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
              <span className="text-xs uppercase tracking-wider text-slate-400">Total Spend</span>
              <span className="text-lg font-bold text-slate-100">
                {formatCurrency(data.total_revenue)}
              </span>
              <span className="text-[11px] text-slate-400">750 Customers</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-2 text-xs">
            {chartData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-1.5 text-slate-300">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span>{entry.name.split(' ')[0]}</span>
                <span className="text-slate-400">({entry.revenuePct}%)</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Tier Breakdown Cards */}
        <div className="lg:col-span-7 flex flex-col gap-3 min-w-0">
          {data.tiers.map((tier) => {
            const config = TIER_CONFIG[tier.tier_id] || TIER_CONFIG.core;
            const Icon = config.icon;
            const isHovered = activeTier === tier.tier_id;

            return (
              <div
                key={tier.tier_id}
                onMouseEnter={() => setActiveTier(tier.tier_id)}
                onMouseLeave={() => setActiveTier(null)}
                className={`p-4 rounded-lg border transition-all ${config.bg} ${
                  isHovered ? 'border-slate-500 scale-[1.01]' : config.border
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-md ${config.bg} ${config.text}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-100">{tier.tier_label}</h4>
                      <p className="text-xs text-slate-400">{tier.threshold_description}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-slate-100">
                      {tier.customer_count} customers
                    </span>
                    <span className="block text-xs text-slate-400">
                      ({tier.customer_percentage}% of base)
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-800/80 text-xs">
                  <div>
                    <span className="text-slate-400 block">Total Revenue</span>
                    <span className="font-semibold text-emerald-400">
                      {formatCurrency(tier.total_revenue)}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      {tier.revenue_percentage}% of total sales
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Average Spend</span>
                    <span className="font-semibold text-cyan-400">
                      {formatCurrency(tier.average_spend)}
                    </span>
                    <span className="text-[10px] text-slate-400 block">Per order</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Spend Range</span>
                    <span className="font-medium text-slate-200">
                      ₹{Math.round(tier.min_spend).toLocaleString('en-IN')} – ₹{Math.round(tier.max_spend).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] text-slate-400 block">Min – Max</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Analytical Callout */}
      <div className="mt-4 p-3 bg-slate-800/40 border border-slate-700/50 rounded-lg text-xs text-slate-300 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
        <p>
          <strong className="text-slate-200 font-medium">Pareto Intelligence:</strong> The top 20% of customers (150 VIP accounts with basket spend ≥ ₹32,762) drive <strong className="text-amber-400 font-medium">47.9%</strong> of all revenue, while the top 70% combined (VIP + Mid-Tier) account for <strong className="text-sky-400 font-medium">93.2%</strong> of total retail revenue.
        </p>
      </div>
    </div>
  );
}
