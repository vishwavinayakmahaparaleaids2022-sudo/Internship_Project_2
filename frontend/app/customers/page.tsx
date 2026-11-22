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
    : `SQLite v${health.data?.version ?? '1.0'}`;

  return (
    <div className="space-y-10 max-w-7xl mx-auto">
      <PageHeader
        title="Customer Intelligence"
        description="Spend tiers, recency cohorts, geographic distribution, and sport affinities."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      <section className="animate-fade-in-up">
        <CustomerKpiCards />
      </section>

      <section className="animate-chart-reveal">
        <CustomerValueTiers />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-chart-reveal" style={{ animationDelay: '60ms' }}>
        <div className="min-w-0">
          <CustomerCatalogSegments />
        </div>
        <div className="min-w-0">
          <CustomerProfileAnalytics />
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-chart-reveal" style={{ animationDelay: '100ms' }}>
        <div className="min-w-0">
          <CustomerCityAnalytics />
        </div>
        <div className="min-w-0">
          <CustomerSportAffinity />
        </div>
      </section>

      <section className="animate-fade-in-up" style={{ animationDelay: '120ms' }}>
        <CustomerRecencyCohorts />
      </section>

      <section className="animate-fade-in-up" style={{ animationDelay: '160ms' }}>
        <CustomerExplorerTable />
      </section>
    </div>
  );
}
