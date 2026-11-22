'use client';

import PageHeader from '@/components/ui/PageHeader';
import { useApiData } from '@/hooks/useApiData';
import { fetchHealth } from '@/lib/api/analytics';
import type { HealthResponse } from '@/types/api';
import SalesKpiCards from '@/components/sales/SalesKpiCards';
import MonthlySalesTrend from '@/components/sales/MonthlySalesTrend';
import CategoryPerformance from '@/components/sales/CategoryPerformance';
import BrandPerformance from '@/components/sales/BrandPerformance';
import PaymentAnalytics from '@/components/sales/PaymentAnalytics';
import ProductPerformanceTable from '@/components/sales/ProductPerformanceTable';

export default function SalesPage() {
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
        title="Commercial Sales & Demand Velocity"
        description="Detailed transaction analytics, monthly revenue progression, 15-category benchmarks, brand market share, and multi-channel payment distribution across Decathlon Sports India."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      {/* 5 Sales KPI Ribbon */}
      <section>
        <SalesKpiCards />
      </section>

      {/* Monthly Trends & Payment Methods Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 min-w-0">
          <MonthlySalesTrend />
        </div>
        <div className="lg:col-span-1 min-w-0">
          <PaymentAnalytics />
        </div>
      </section>

      {/* Category Performance & Brand Performance Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0">
          <CategoryPerformance />
        </div>
        <div className="min-w-0">
          <BrandPerformance />
        </div>
      </section>

      {/* Product Catalog Performance Explorer */}
      <section className="min-w-0">
        <ProductPerformanceTable />
      </section>
    </div>
  );
}
