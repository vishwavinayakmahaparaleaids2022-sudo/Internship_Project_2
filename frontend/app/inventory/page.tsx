'use client';

import { useState } from 'react';
import PageHeader from '@/components/ui/PageHeader';
import { useApiData } from '@/hooks/useApiData';
import { fetchHealth } from '@/lib/api/analytics';
import type { HealthResponse } from '@/types/api';
import InventoryKpiCards from '@/components/inventory/InventoryKpiCards';
import StockHealthDistribution from '@/components/inventory/StockHealthDistribution';
import InventoryDistribution from '@/components/inventory/InventoryDistribution';
import AbcInventoryAnalysis from '@/components/inventory/AbcInventoryAnalysis';
import ReplenishmentActionQueue from '@/components/inventory/ReplenishmentActionQueue';
import InventoryExplorerTable from '@/components/inventory/InventoryExplorerTable';
import SkuInventoryModal from '@/components/inventory/SkuInventoryModal';

export default function InventoryPage() {
  const [selectedSkuId, setSelectedSkuId] = useState<number | null>(null);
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
    <div className="space-y-10 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Inventory & Supply Chain"
        description="Stock levels, SCM priorities, replenishment queue, and SKU-level inspection."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      <section className="animate-fade-in-up" aria-label="Inventory Overview KPIs">
        <InventoryKpiCards />
      </section>

      <section className="animate-chart-reveal" aria-label="Stock Health and SCM Priority Matrix">
        <StockHealthDistribution />
      </section>

      <section className="animate-chart-reveal" style={{ animationDelay: '60ms' }} aria-label="Inventory Distribution">
        <InventoryDistribution />
      </section>

      <section className="animate-chart-reveal" style={{ animationDelay: '100ms' }} aria-label="ABC Pareto Inventory Allocation">
        <AbcInventoryAnalysis />
      </section>

      <section className="animate-fade-in-up" style={{ animationDelay: '120ms' }} aria-label="Replenishment Action Queue">
        <ReplenishmentActionQueue onSelectSku={setSelectedSkuId} />
      </section>

      <section className="animate-fade-in-up" style={{ animationDelay: '160ms' }} aria-label="Master Inventory Explorer">
        <InventoryExplorerTable onSelectSku={setSelectedSkuId} />
      </section>

      {selectedSkuId && (
        <SkuInventoryModal
          productId={selectedSkuId}
          onClose={() => setSelectedSkuId(null)}
        />
      )}
    </div>
  );
}
