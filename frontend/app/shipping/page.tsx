'use client';

import PageHeader from '@/components/ui/PageHeader';
import { useApiData } from '@/hooks/useApiData';
import { fetchHealth } from '@/lib/api/analytics';
import type { HealthResponse } from '@/types/api';
import ShippingKpiCards from '@/components/shipping/ShippingKpiCards';
import ShippingMethodPerformance from '@/components/shipping/ShippingMethodPerformance';
import ShippingDelayDistribution from '@/components/shipping/ShippingDelayDistribution';
import { Info, ShieldCheck } from 'lucide-react';

export default function ShippingPage() {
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
    : `SQLite v${health.data?.version ?? '1.0'}`;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <PageHeader
        title="Logistics & Delivery Operations"
        description="Fulfillment SLAs, delivered-order transit performance, and carrier method efficiency."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      {/* Critical SLA Methodology Disclosure */}
      <div className="bg-[#FAF9F5] border border-[#E2DDD2] rounded-xl p-4.5 sm:p-5 flex items-start gap-3.5 text-xs text-[#787D74] shadow-[0_1px_2px_rgba(51,56,49,0.03)]">
        <div className="p-1 rounded-md bg-white border border-[#EDE8DF] text-[#526044] shrink-0 mt-0.5">
          <Info className="w-4 h-4" />
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-[#333831] text-sm">
            Delivered-Order SLA Denominator Protocol (501 Completed Deliveries)
          </p>
          <p className="leading-relaxed">
            Carrier on-time delivery rates and delay durations are strictly calculated over the <strong>501 completed deliveries</strong> where actual arrival timestamps exist. The remaining 249 orders in the 750-shipment ledger are either currently in transit or undelivered, and are excluded from final delivery SLA calculation to prevent artificial latency distortion.
          </p>
        </div>
      </div>

      {/* Section 1: Top KPI Cards */}
      <section className="animate-fade-in-up">
        <ShippingKpiCards />
      </section>

      {/* Section 2: Method Performance & Delay Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-chart-reveal">
        <div className="min-w-0">
          <ShippingMethodPerformance />
        </div>
        <div className="min-w-0">
          <ShippingDelayDistribution />
        </div>
      </section>

      {/* Audit Footnote */}
      <div className="pt-2 border-t border-[#EDE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#9A9E95]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#526044]" />
          <span>Validated Logistics Ledger: 750 Shipments • 501 Delivered Orders • 182 On-Time (36.33%) • 319 Delayed (63.67%)</span>
        </div>
        <span className="font-medium text-[#787D74]">Backend API: /analytics/shipping/*</span>
      </div>
    </div>
  );
}
