'use client';

import { useState, useEffect } from 'react';
import { Calendar, CheckCircle, AlertTriangle, Snowflake, Sparkles } from 'lucide-react';
import { formatCurrency, formatPercent } from '@/lib/utils/formatting';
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
    border: 'border-[#CAD8C5]',
    bg: 'bg-[#E8EDE4]/40',
    badgeBg: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
    text: 'text-[#526044]',
    accent: '#526044',
    icon: CheckCircle,
  },
  moderate: {
    border: 'border-[#CAD8C5]',
    bg: 'bg-[#F4F6F1]',
    badgeBg: 'bg-[#F4F6F1] text-[#7E8F6A] border-[#CAD8C5]',
    text: 'text-[#7E8F6A]',
    accent: '#7E8F6A',
    icon: Sparkles,
  },
  cooling_off: {
    border: 'border-[#EAE6DC]',
    bg: 'bg-[#FAF8F5]',
    badgeBg: 'bg-[#FAF8F5] text-[#7A5B30] border-[#E5D7B8]',
    text: 'text-[#B58A63]',
    accent: '#B58A63',
    icon: AlertTriangle,
  },
  dormant: {
    border: 'border-[#E2DDD2]',
    bg: 'bg-[#FBF1EC]',
    badgeBg: 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]',
    text: 'text-[#C88E72]',
    accent: '#C88E72',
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
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)]">
      <SectionHeader
        title="Purchase Recency Cohorts (Bimonthly Distribution)"
        description="Temporal customer engagement categorized by days elapsed from order date to dataset anchor (31-Aug-2026)"
        action={
          <div className="flex items-center gap-1.5 text-xs text-[#526044] bg-[#E8EDE4] px-3 py-1 rounded-full border border-[#CAD8C5] font-medium">
            <Calendar className="w-3.5 h-3.5" />
            <span>Anchor: 31-Aug-2026</span>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
        {data.cohorts.map((cohort) => {
          const style = COHORT_STYLES[cohort.cohort_id] || COHORT_STYLES.active;
          const Icon = style.icon;

          return (
            <div
              key={cohort.cohort_id}
              className={`p-4 rounded-xl border ${style.border} ${style.bg} transition-all hover:shadow-xs`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style.badgeBg}`}>
                  <Icon className="w-3.5 h-3.5" />
                  {cohort.cohort_label}
                </span>
                <span className="text-[11px] text-[#787D74] font-medium">
                  {cohort.days_range}
                </span>
              </div>

              <div className="space-y-2">
                <div>
                  <div className="flex justify-between items-baseline text-xs mb-1">
                    <span className="text-[#787D74]">Accounts:</span>
                    <span className="font-bold text-[#333831]">
                      {cohort.customer_count}{' '}
                      <span className="text-[11px] font-normal text-[#787D74]">
                        ({formatPercent(cohort.customer_percentage)})
                      </span>
                    </span>
                  </div>
                  <div className="w-full bg-[#EAE6DC] rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${cohort.customer_percentage}%`,
                        backgroundColor: style.accent,
                      }}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-[#EDE8DF]/60 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#787D74]">Revenue:</span>
                    <span className="font-semibold text-[#526044]">{formatCurrency(cohort.total_revenue)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#787D74]">Avg Basket:</span>
                    <span className="text-[#787D74] font-mono">{formatCurrency(cohort.average_spend)}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
