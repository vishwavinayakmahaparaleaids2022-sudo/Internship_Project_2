'use client';

import { useState, useEffect } from 'react';
import { Calendar, CheckCircle, AlertTriangle, Snowflake, Sparkles } from 'lucide-react';
import { formatCurrency } from '@/lib/utils/formatting';
import { fetchCustomerRecency } from '@/lib/api/customers';
import type { CustomerRecencyResponse } from '@/types/api';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const COHORT_STYLES: Record<
  string,
  {
    border: string;
    bg: string;
    badgeBg: string;
    text: string;
    accent: string;
    icon: typeof CheckCircle;
  }
> = {
  active: {
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/5',
    badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    text: 'text-emerald-400',
    accent: '#10b981',
    icon: CheckCircle,
  },
  moderate: {
    border: 'border-blue-500/30',
    bg: 'bg-blue-500/5',
    badgeBg: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    text: 'text-blue-400',
    accent: '#3b82f6',
    icon: Sparkles,
  },
  cooling_off: {
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/5',
    badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    text: 'text-amber-400',
    accent: '#f59e0b',
    icon: AlertTriangle,
  },
  dormant: {
    border: 'border-rose-500/30',
    bg: 'bg-rose-500/5',
    badgeBg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    text: 'text-rose-400',
    accent: '#f43f5e',
    icon: Snowflake,
  },
};

export default function CustomerRecencyCohorts() {
  const [data, setData] = useState<CustomerRecencyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCustomerRecency();
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load customer recency analysis');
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
        message={error || 'Unable to compute purchase recency distribution.'}
        onRetry={loadData}
      />
    );
  }

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm">
      <SectionHeader
        title="Purchase Recency Cohorts (Bimonthly Distribution)"
        action={
          <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-800/60 px-2.5 py-1 rounded-md border border-slate-700/50">
            <Calendar className="w-3.5 h-3.5 text-blue-400" />
            <span>Anchor: 31-Aug-2026</span>
          </div>
        }
      />
      <p className="text-xs text-slate-400 -mt-2 mb-4">
        Elapsed days from last order date relative to dataset fixed anchor date (August 31, 2026)
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
        {data.cohorts.map((cohort) => {
          const style = COHORT_STYLES[cohort.cohort_id] || COHORT_STYLES.active;
          const Icon = style.icon;

          return (
            <div
              key={cohort.cohort_id}
              className={`p-4 rounded-xl border ${style.border} ${style.bg} flex flex-col justify-between transition-all hover:border-slate-600`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${style.badgeBg}`}
                  >
                    <Icon className="w-3 h-3" />
                    {cohort.cohort_label.split(' ')[0]}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {cohort.days_range}
                  </span>
                </div>

                <div className="mt-2">
                  <span className="text-2xl font-bold text-slate-100">
                    {cohort.customer_count}
                  </span>
                  <span className="text-xs text-slate-400 ml-1.5">
                    ({cohort.customer_percentage}%)
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">Unique Customers</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Gross Sales:</span>
                  <span className="font-medium text-emerald-400">
                    {formatCurrency(cohort.total_revenue)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Average Spend:</span>
                  <span className="font-medium text-cyan-400">
                    {formatCurrency(cohort.average_spend)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400 text-[11px]">
                  <span>Observed Range:</span>
                  <span className="text-slate-300">{cohort.min_days}d – {cohort.max_days}d</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recency Distribution Bar */}
      <div className="mt-4 p-3 bg-slate-800/40 border border-slate-700/50 rounded-lg">
        <div className="flex justify-between text-xs text-slate-400 mb-1.5">
          <span>Recent (0–60d)</span>
          <span>Moderate (61–120d)</span>
          <span>Cooling Off (121–180d)</span>
          <span>Dormant (181–243d)</span>
        </div>
        <div className="h-3 w-full rounded-full bg-slate-800 flex overflow-hidden">
          {data.cohorts.map((c) => {
            const style = COHORT_STYLES[c.cohort_id] || COHORT_STYLES.active;
            return (
              <div
                key={c.cohort_id}
                style={{
                  width: `${c.customer_percentage}%`,
                  backgroundColor: style.accent,
                }}
                title={`${c.cohort_label}: ${c.customer_count} (${c.customer_percentage}%)`}
                className="h-full transition-all hover:opacity-80"
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
