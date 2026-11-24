'use client';

import PageHeader from '@/components/ui/PageHeader';
import { useApiData } from '@/hooks/useApiData';
import { fetchHealth } from '@/lib/api/analytics';
import type { HealthResponse } from '@/types/api';
import IntelligenceGovernanceBanner from '@/components/intelligence/IntelligenceGovernanceBanner';
import ShippingDelayPredictorForm from '@/components/intelligence/ShippingDelayPredictorForm';
import DemandTierPredictorForm from '@/components/intelligence/DemandTierPredictorForm';
import { ShieldCheck, Info } from 'lucide-react';

export default function IntelligencePage() {
  const health = useApiData<HealthResponse>(fetchHealth);

  const backendStatus = health.loading
    ? 'loading'
    : health.error
    ? 'disconnected'
    : 'connected';

  const statusLabel = health.loading
    ? 'Connecting…'
    : health.error
    ? 'Backend Offline'
    : `ML Governance v1.0 • SQLite v${health.data?.version ?? '1.0'}`;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <PageHeader
        title="Predictive Intelligence & ML Models"
        description="Unified model governance, interactive delay latency estimation, and experimental demand velocity classification."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      {/* Governance & Architecture Protocol Banner */}
      <section className="animate-fade-in-up">
        <IntelligenceGovernanceBanner />
      </section>

      {/* Interactive Model Demonstrations */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-chart-reveal">
        <div className="min-w-0">
          <ShippingDelayPredictorForm />
        </div>
        <div className="min-w-0">
          <DemandTierPredictorForm />
        </div>
      </section>

      {/* Audit Footnote */}
      <div className="pt-2 border-t border-[#EDE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#9A9E95]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#526044]" />
          <span>Audited ML Models: Logistic Regression (Shipping Delay) • Random Forest (Demand Tier) • Pure Scikit-Learn</span>
        </div>
        <span className="font-medium text-[#787D74]">Backend API: /intelligence/predict/*</span>
      </div>
    </div>
  );
}
