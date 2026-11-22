'use client';

import PageHeader from '@/components/ui/PageHeader';
import { useApiData } from '@/hooks/useApiData';
import { fetchHealth } from '@/lib/api/analytics';
import type { HealthResponse } from '@/types/api';
import CustomerKpiCards from '@/components/customers/CustomerKpiCards';
import CustomerValueTiers from '@/components/customers/CustomerValueTiers';
import CustomerCatalogSegments from '@/components/customers/CustomerCatalogSegments';
import CustomerProfileAnalytics from '@/components/customers/CustomerProfileAnalytics';
import CustomerCityAnalytics from '@/components/customers/CustomerCityAnalytics';
import CustomerSportAffinity from '@/components/customers/CustomerSportAffinity';
import CustomerRecencyCohorts from '@/components/customers/CustomerRecencyCohorts';
import CustomerExplorerTable from '@/components/customers/CustomerExplorerTable';

export default function CustomersPage() {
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
    : `SQLite Engine v${health.data?.version ?? '1.0'}`;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Editorial Header */}
      <PageHeader
        title="Customer Intelligence & Segmentation"
        description="Empirical spend stratification (VIP, Mid-Tier, Core), bimonthly purchase recency cohorts, geographic metropolitan analytics, demographic life-stage profiles, sport discipline affinities, and master customer dossier explorer across all 750 registered accounts."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      {/* 6 KPI Cards Ribbon */}
      <section>
        <CustomerKpiCards />
      </section>

      {/* Empirical Value Tiers (Pareto Analysis) */}
      <section>
        <CustomerValueTiers />
      </section>

      {/* Catalog Segments & Life-Stage Demographics */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0">
          <CustomerCatalogSegments />
        </div>
        <div className="min-w-0">
          <CustomerProfileAnalytics />
        </div>
      </section>

      {/* Geographic Distribution & Sport Affinities */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0">
          <CustomerCityAnalytics />
        </div>
        <div className="min-w-0">
          <CustomerSportAffinity />
        </div>
      </section>

      {/* Purchase Recency Cohorts */}
      <section>
        <CustomerRecencyCohorts />
      </section>

      {/* Master Customer Intelligence Explorer */}
      <section>
        <CustomerExplorerTable />
      </section>
    </div>
  );
}
