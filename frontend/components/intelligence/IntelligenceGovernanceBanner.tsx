'use client';

import { ShieldAlert, Cpu, Sparkles, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { IntelligenceStatusResponse } from '@/types/api';
import { useApiData } from '@/hooks/useApiData';
import { fetchIntelligenceStatus } from '@/lib/api/intelligence';
import ErrorState from '@/components/ui/ErrorState';

export default function IntelligenceGovernanceBanner() {
  const { data, loading, error, refetch } = useApiData<IntelligenceStatusResponse>(fetchIntelligenceStatus);

  if (loading) {
    return (
      <div className="bg-white border border-[#EDE8DF] rounded-xl p-6 animate-pulse space-y-3">
        <div className="h-5 bg-[#EDE8DF] rounded w-1/3" />
        <div className="h-4 bg-[#EDE8DF]/60 rounded w-2/3" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  return (
    <div className="bg-white border border-[#EDE8DF] rounded-xl p-6 space-y-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE8DF] pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#526044] bg-[#E8EDE4] px-2.5 py-0.5 rounded-full border border-[#CAD8C5]">
              ML Governance Protocol
            </span>
            <span className="text-xs font-medium text-[#787D74]">System Status: {data?.system_status ?? 'HEALTHY'}</span>
          </div>
          <h3 className="text-lg font-bold text-[#333831]">
            Deterministic Rules vs. Experimental ML Boundaries
          </h3>
        </div>
        <div className="flex items-center gap-2 text-xs self-start sm:self-auto">
          <span className="px-3 py-1 rounded-full bg-[#E8EDE4] text-[#526044] font-semibold border border-[#CAD8C5] flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Deterministic SCM Sovereign
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-[#FAF9F5] border border-[#EDE8DF] space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#526044]">
            <CheckCircle2 className="w-4 h-4" />
            <h4>Deterministic Operational Engines (Production Authority)</h4>
          </div>
          <p className="text-xs text-[#787D74] leading-relaxed">
            All warehouse reorders, stockout alerts, and SCM priority assignments are governed strictly by deterministic mathematical formulas: <code>max(0, 2R - S)</code>, Stockout Vulnerability Index (SVI), and 243-day velocity tracking.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF9F5] border border-[#EDE8DF] space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#C88E72]">
            <AlertTriangle className="w-4 h-4" />
            <h4>Experimental Machine Learning (Demonstration Only)</h4>
          </div>
          <p className="text-xs text-[#787D74] leading-relaxed">
            Inference models (Random Forest Demand Tier Classifier & Logistic Regression Shipping Delay Predictor) are research demonstrations. ML predictions are strictly advisory and <strong>NEVER mutate inventory rules or trigger purchase orders</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
