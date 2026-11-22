'use client';

import PageHeader from '@/components/ui/PageHeader';
import { useApiData } from '@/hooks/useApiData';
import { fetchHealth } from '@/lib/api/analytics';
import type { HealthResponse } from '@/types/api';
import ProductKpiCards from '@/components/products/ProductKpiCards';
import ABCParetoAnalysis from '@/components/products/ABCParetoAnalysis';
import InventoryPriorityDistribution from '@/components/products/InventoryPriorityDistribution';
import DemandTierAnalytics from '@/components/products/DemandTierAnalytics';
import MLDemandGovernanceCard from '@/components/products/MLDemandGovernanceCard';
import ProductCatalogTable from '@/components/products/ProductCatalogTable';

export default function ProductsPage() {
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
        title="Product Catalog & Demand"
        description="SKU inventory, demand velocity, ABC distribution, and ML demand classification."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      <section className="animate-fade-in-up">
        <ProductKpiCards />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-chart-reveal">
        <div className="min-w-0">
          <ABCParetoAnalysis />
        </div>
        <div className="min-w-0">
          <InventoryPriorityDistribution />
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-chart-reveal" style={{ animationDelay: '80ms' }}>
        <div className="min-w-0">
          <DemandTierAnalytics />
        </div>
        <div className="min-w-0">
          <MLDemandGovernanceCard />
        </div>
      </section>

      <section className="min-w-0 animate-fade-in-up" style={{ animationDelay: '120ms' }}>
        <ProductCatalogTable />
      </section>
    </div>
  );
}
