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
    : `SQLite Engine v${health.data?.version ?? '1.0'}`;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Editorial Header */}
      <PageHeader
        title="Product Catalog & Demand Intelligence"
        description="Comprehensive SKU inventory monitoring, historical demand velocity, ABC Pareto distribution, deterministic SCM replenishment priority matrix, and experimental ML demand classification governance across all 750 Decathlon SKUs."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      {/* 6 Product KPI Ribbon */}
      <section>
        <ProductKpiCards />
      </section>

      {/* ABC Pareto & Inventory Priority Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0">
          <ABCParetoAnalysis />
        </div>
        <div className="min-w-0">
          <InventoryPriorityDistribution />
        </div>
      </section>

      {/* Demand Tier Analytics & ML Governance Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0">
          <DemandTierAnalytics />
        </div>
        <div className="min-w-0">
          <MLDemandGovernanceCard />
        </div>
      </section>

      {/* Master Product Catalog Explorer */}
      <section className="min-w-0">
        <ProductCatalogTable />
      </section>
    </div>
  );
}
