'use client';

import { useState } from 'react';
import PageHeader from '@/components/ui/PageHeader';
import InventoryKpiCards from '@/components/inventory/InventoryKpiCards';
import StockHealthDistribution from '@/components/inventory/StockHealthDistribution';
import InventoryDistribution from '@/components/inventory/InventoryDistribution';
import AbcInventoryAnalysis from '@/components/inventory/AbcInventoryAnalysis';
import ReplenishmentActionQueue from '@/components/inventory/ReplenishmentActionQueue';
import InventoryExplorerTable from '@/components/inventory/InventoryExplorerTable';
import SkuInventoryModal from '@/components/inventory/SkuInventoryModal';

export default function InventoryPage() {
  const [selectedSkuId, setSelectedSkuId] = useState<number | null>(null);

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <PageHeader
        title="Inventory Management & SCM Intelligence"
        description="Physical stock monitoring, deterministic SCM priority stratification, replenishment intelligence, and SKU-level inspection"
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
