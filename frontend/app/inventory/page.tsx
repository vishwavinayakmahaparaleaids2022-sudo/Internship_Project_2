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
    : `SQLite Engine v${health.data?.version ?? '1.0'}`;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <PageHeader
        title="Inventory Management & SCM Intelligence"
        description="Physical stock surveillance, deterministic SCM priority stratification, 2R-S replenishment intelligence, zero-demand anomaly safeguards, and SKU-level inspection across all 750 catalog items."
        status={backendStatus as 'connected' | 'disconnected' | 'loading'}
        statusLabel={statusLabel}
      />

      {/* Section A: Inventory Overview KPI Ribbon */}
      <section aria-label="Inventory Overview KPIs">
        <InventoryKpiCards />
      </section>

      {/* Section B: Stock Health & SCM Priorities */}
      <section aria-label="Stock Health and SCM Priority Matrix">
        <StockHealthDistribution />
      </section>

      {/* Section C: Inventory Distribution across Categories & Brands */}
      <section aria-label="Inventory Distribution">
        <InventoryDistribution />
      </section>

      {/* Section D: ABC Pareto Inventory Allocation Analysis */}
      <section aria-label="ABC Pareto Inventory Allocation">
        <AbcInventoryAnalysis />
      </section>

      {/* Section E: Replenishment Action Queue & Zero-Demand Safeguards */}
      <section aria-label="Replenishment Action Queue">
        <ReplenishmentActionQueue onSelectSku={setSelectedSkuId} />
      </section>

      {/* Section F: Master SKU Inventory Explorer Grid */}
      <section aria-label="Master Inventory Explorer">
        <InventoryExplorerTable onSelectSku={setSelectedSkuId} />
      </section>

      {/* Section G: SKU Inventory Detail Dossier Modal */}
      {selectedSkuId && (
        <SkuInventoryModal
          productId={selectedSkuId}
          onClose={() => setSelectedSkuId(null)}
        />
      )}
    </div>
  );
}
