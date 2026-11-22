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
    : `SQLite v${health.data?.version ?? '1.0'}`;

  return (
    <div className="space-y-10 max-w-7xl mx-auto">
      <PageHeader
        title="Sales Performance"
        description="Revenue progression, category benchmarks, and payment distribution."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      <section className="animate-fade-in-up">
        <SalesKpiCards />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-chart-reveal">
        <div className="lg:col-span-2 min-w-0">
          <MonthlySalesTrend />
        </div>
        <div className="lg:col-span-1 min-w-0">
          <PaymentAnalytics />
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-chart-reveal" style={{ animationDelay: '80ms' }}>
        <div className="min-w-0">
          <CategoryPerformance />
        </div>
        <div className="min-w-0">
          <BrandPerformance />
        </div>
      </section>

      <section className="min-w-0 animate-fade-in-up" style={{ animationDelay: '120ms' }}>
        <ProductPerformanceTable />
      </section>
    </div>
  );
}
