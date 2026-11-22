'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  Search,
  AlertOctagon,
  Eye,
  Info,
  ClockAlert,
} from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import LoadingSkeleton from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import EmptyState from '@/components/ui/EmptyState';
import { formatNumber } from '@/lib/utils/formatting';
import { fetchDemandProducts } from '@/lib/api/demand';
import type { ProductDemandItem } from '@/types/api';

interface ReplenishmentActionQueueProps {
  onSelectSku: (productId: number) => void;
}

type TabFilter = 'all' | 'critical' | 'standard' | 'zero_demand';

export default function ReplenishmentActionQueue({ onSelectSku }: ReplenishmentActionQueueProps) {
  const [items, setItems] = useState<ProductDemandItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter & Search State
  const [tab, setTab] = useState<TabFilter>('all');
  const [search, setSearch] = useState('');

  const loadQueue = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch all low stock items (91 SKUs)
      const res = await fetchDemandProducts({
        limit: 150,
        isLowStock: true,
        sortBy: 'svi',
        sortDir: 'desc',
      });
      setItems(res.items);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load replenishment queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const counts = useMemo(() => {
    const critical = items.filter((i) => i.replenishment_priority === 'CRITICAL_EXPEDITE').length;
    const standard = items.filter((i) => i.replenishment_priority === 'REORDER_STANDARD').length;
    const zeroDemand = items.filter((i) => i.is_zero_demand).length;
    return { all: items.length, critical, standard, zeroDemand };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Tab filter
      if (tab === 'critical' && item.replenishment_priority !== 'CRITICAL_EXPEDITE') return false;
      if (tab === 'standard' && item.replenishment_priority !== 'REORDER_STANDARD') return false;
      if (tab === 'zero_demand' && !item.is_zero_demand) return false;

      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = item.product_name.toLowerCase().includes(q);
        const matchId = String(item.product_id).includes(q);
        const matchCategory = item.sport_category.toLowerCase().includes(q);
        const matchBrand = item.brand.toLowerCase().includes(q);
        if (!matchName && !matchId && !matchCategory && !matchBrand) return false;
      }

      return true;
    });
  }, [items, tab, search]);

  if (loading) {
    return (
      <div className="bg-white border border-[#E2DDD2] rounded-xl p-6">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={loadQueue} />;

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EDE8DF]">
        <div>
          <SectionHeader
            title="Immediate Replenishment Action Queue"
            description="Prioritized queue of stock-depleted products requiring restock actions, with automated zero-demand anomaly safeguards"
            action={
              <span className="text-xs text-[#C88E72] font-semibold bg-[#FBF1EC] px-3 py-1 rounded-full border border-[#E8C2B3]">
                91 SKUs Below Safety Point (1,633-Unit Immediate Gap)
              </span>
            }
          />
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#787D74] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search queue…"
            aria-label="Search replenishment action queue"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[#333831] placeholder-[#787D74] focus:outline-hidden focus:border-[#7E8F6A]"
          />
        </div>
      </div>

      {/* Tabs Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setTab('all')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            tab === 'all'
              ? 'bg-[#526044] text-white shadow-xs'
              : 'bg-[#F7F6F0] text-[#787D74] hover:text-[#333831] border border-[#EAE6DC]'
          }`}
        >
          <span>All Low-Stock</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/15 font-mono">
            {counts.all}
          </span>
        </button>

        <button
          onClick={() => setTab('critical')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            tab === 'critical'
              ? 'bg-[#C88E72] text-white shadow-xs'
              : 'bg-[#F7F6F0] text-[#787D74] hover:text-[#333831] border border-[#EAE6DC]'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Critical Expedite</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/15 font-mono">
            {counts.critical}
          </span>
        </button>

        <button
          onClick={() => setTab('standard')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            tab === 'standard'
              ? 'bg-[#B58A63] text-white shadow-xs'
              : 'bg-[#F7F6F0] text-[#787D74] hover:text-[#333831] border border-[#EAE6DC]'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Standard Reorder</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/15 font-mono">
            {counts.standard}
          </span>
        </button>

        <button
          onClick={() => setTab('zero_demand')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            tab === 'zero_demand'
              ? 'bg-[#787D74] text-white shadow-xs'
              : 'bg-[#F7F6F0] text-[#787D74] hover:text-[#333831] border border-[#EAE6DC]'
          }`}
        >
          <ClockAlert className="w-3.5 h-3.5" />
          <span>Zero-Demand Anomaly Safeguard</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/15 font-mono">
            {counts.zeroDemand}
          </span>
        </button>
      </div>

      {/* Zero-Demand Anomaly Warning Banner */}
      {tab === 'zero_demand' && (
        <div className="p-3.5 rounded-lg border border-[#E8DEC8] bg-[#FAF6EE] text-xs text-[#5C4D35] flex items-start gap-3">
          <AlertOctagon className="w-5 h-5 text-[#B58A63] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#38422E]">
              Zero-Demand Replenishment Safeguard Active (27 Low-Stock SKUs)
            </p>
            <p className="text-[#5C4D35] leading-relaxed text-[11px]">
              These 27 SKUs have had <strong className="text-[#333831]">zero customer sales</strong> across the 243-day window. While currently below their reorder safety threshold with an immediate deficit of <strong className="text-[#333831]">517 units</strong> (and a calculated 2× buffer restock target of <strong className="text-[#333831]">1,619 units</strong>), low physical stock does not indicate future customer demand. Procuring additional inventory without sales validation risks locking physical capacity into non-moving stock.
            </p>
          </div>
        </div>
      )}

      {/* Replenishment Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#FAF8F5] text-[#787D74] border-b border-[#E2DDD2]">
            <tr>
              <th className="py-3 px-3 font-semibold uppercase tracking-wider">SKU / Product</th>
              <th className="py-3 px-3 font-semibold uppercase tracking-wider">Category</th>
              <th className="py-3 px-3 font-semibold uppercase tracking-wider">Brand</th>
              <th className="py-3 px-3 text-right font-semibold uppercase tracking-wider">Current Stock</th>
              <th className="py-3 px-3 text-right font-semibold uppercase tracking-wider">Reorder Point</th>
              <th className="py-3 px-3 text-right font-semibold uppercase tracking-wider">Stock Gap</th>
              <th className="py-3 px-3 text-right font-semibold uppercase tracking-wider">Replenish Qty (2R-S)</th>
              <th className="py-3 px-3 text-center font-semibold uppercase tracking-wider">Priority</th>
              <th className="py-3 px-3 text-center font-semibold uppercase tracking-wider">Demand Tier</th>
              <th className="py-3 px-3 text-center font-semibold uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE8DF]">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-8 text-center text-[#787D74]">
                  <EmptyState title="No Items Found" description="No matching replenishment candidates found in this queue slice." />
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const isCrit = item.replenishment_priority === 'CRITICAL_EXPEDITE';

                return (
                  <tr
                    key={item.product_id}
                    onClick={() => onSelectSku(item.product_id)}
                    tabIndex={0}
                    role="button"
                    aria-label={`View dossier for ${item.product_name}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectSku(item.product_id);
                      }
                    }}
                    className="hover:bg-[#F7F6F0]/80 cursor-pointer transition-colors group focus:outline-hidden focus:bg-[#F7F6F0]"
                  >
                    {/* SKU / Name */}
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#333831] group-hover:text-[#526044] transition-colors">
                        {item.product_name}
                      </div>
                      <span className="font-mono text-[10px] text-[#787D74]">
                        SKU: #{item.product_id}
                      </span>
                    </td>

                    {/* Category */}
                    <td className="py-3 px-3 text-[#526044] font-medium">{item.sport_category}</td>

                    {/* Brand */}
                    <td className="py-3 px-3 text-[#787D74]">{item.brand}</td>

                    {/* Stock */}
                    <td className="py-3 px-3 text-right font-bold text-[#C88E72] tabular-nums">
                      {item.current_stock}
                    </td>

                    {/* Reorder Point */}
                    <td className="py-3 px-3 text-right text-[#787D74] tabular-nums">
                      {item.reorder_level}
                    </td>

                    {/* Stock Gap */}
                    <td className="py-3 px-3 text-right font-semibold text-[#B58A63] tabular-nums">
                      +{item.stock_gap}
                    </td>

                    {/* Replenishment Qty */}
                    <td className="py-3 px-3 text-right font-bold text-[#526044] tabular-nums">
                      {item.required_replenishment_units}
                    </td>

                    {/* Priority Badge */}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                          isCrit
                            ? 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]'
                            : 'bg-[#F9F5EC] text-[#7A5B30] border-[#E5D7B8]'
                        }`}
                      >
                        {isCrit ? 'Critical Expedite' : 'Standard Reorder'}
                      </span>
                    </td>

                    {/* Demand Tier */}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium border ${
                          item.is_zero_demand
                            ? 'bg-[#FAF6EE] text-[#7A5B30] border-[#E8DEC8]'
                            : 'bg-[#F7F6F0] text-[#787D74] border-[#E2DDD2]'
                        }`}
                      >
                        {item.is_zero_demand ? 'Zero (Anomaly)' : item.demand_tier}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSku(item.product_id);
                        }}
                        aria-label={`View dossier for ${item.product_name}`}
                        className="p-1.5 rounded-md hover:bg-[#E8EDE4] text-[#787D74] hover:text-[#526044] transition-colors"
                        title="Inspect SKU Dossier"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mandatory Rule-Based Methodology Disclosure */}
      <div className="flex items-center gap-2 text-[11px] text-[#787D74] px-3.5 py-2.5 bg-[#FAF8F5] rounded-lg border border-[#E2DDD2]">
        <Info className="w-3.5 h-3.5 text-[#526044] shrink-0" />
        <span>
          <strong className="text-[#333831]">Operational Disclaimer:</strong> Replenishment quantities are rule-based estimates derived from current stock and reorder thresholds via <code className="text-[#526044] font-semibold">Q = max(0, 2R − S)</code>. Supplier lead times, procurement costs, demand variability, and purchase-order batch constraints are unavailable in the source data.
        </span>
      </div>
    </div>
  );
}
