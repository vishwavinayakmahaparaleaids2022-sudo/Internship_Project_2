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
  CheckCircle,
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
      <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 space-y-3">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={loadQueue} />;

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <SectionHeader
            title="Immediate Replenishment Action Queue"
            action={
              <span className="text-xs text-amber-400 font-medium">
                91 SKUs Below Safety Point (1,633-Unit Immediate Gap)
              </span>
            }
          />
          <p className="text-xs text-slate-400 -mt-2">
            Prioritized queue of stock-depleted products requiring restock actions, with automated zero-demand anomaly safeguards
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search queue..."
            aria-label="Search replenishment action queue"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-800/80 border border-slate-700/80 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Tabs Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setTab('all')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors ${
            tab === 'all'
              ? 'bg-blue-600 text-white font-medium'
              : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-slate-700/50'
          }`}
        >
          <span>All Low-Stock</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/30">
            {counts.all}
          </span>
        </button>

        <button
          onClick={() => setTab('critical')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors ${
            tab === 'critical'
              ? 'bg-rose-600 text-white font-medium'
              : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-slate-700/50'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Critical Expedite</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/30">
            {counts.critical}
          </span>
        </button>

        <button
          onClick={() => setTab('standard')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors ${
            tab === 'standard'
              ? 'bg-amber-600 text-white font-medium'
              : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-slate-700/50'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Standard Reorder</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/30">
            {counts.standard}
          </span>
        </button>

        <button
          onClick={() => setTab('zero_demand')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors ${
            tab === 'zero_demand'
              ? 'bg-purple-600 text-white font-medium'
              : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-slate-700/50'
          }`}
        >
          <ClockAlert className="w-3.5 h-3.5" />
          <span>Zero-Demand Anomaly Safeguard</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/30">
            {counts.zeroDemand}
          </span>
        </button>
      </div>

      {/* Zero-Demand Anomaly Warning Banner */}
      {tab === 'zero_demand' && (
        <div className="p-3.5 rounded-lg border border-purple-500/30 bg-purple-500/10 text-xs text-purple-200 flex items-start gap-3">
          <AlertOctagon className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-purple-300">
              Zero-Demand Replenishment Safeguard Active (27 Low-Stock SKUs)
            </p>
            <p className="text-purple-300/80 leading-relaxed text-[11px]">
              These 27 SKUs have had <strong className="text-white">zero customer sales</strong> across the 243-day window. While currently below their reorder safety threshold with an immediate deficit of <strong className="text-white">517 units</strong> (and a calculated 2× buffer restock target of <strong className="text-white">1,619 units</strong>), low physical stock does not indicate future customer demand. Procuring additional inventory without sales validation risks locking physical capacity into non-moving stock.
            </p>
          </div>
        </div>
      )}

      {/* Replenishment Table Container */}
      <div className="overflow-x-auto rounded-lg border border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-800/70 text-slate-400 border-b border-slate-700/80">
            <tr>
              <th className="py-2.5 px-3">SKU / Product</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">Brand</th>
              <th className="py-2.5 px-3 text-right">Current Stock</th>
              <th className="py-2.5 px-3 text-right">Reorder Point</th>
              <th className="py-2.5 px-3 text-right">Stock Gap</th>
              <th className="py-2.5 px-3 text-right">Replenish Qty (2R-S)</th>
              <th className="py-2.5 px-3 text-center">Priority</th>
              <th className="py-2.5 px-3 text-center">Demand Tier</th>
              <th className="py-2.5 px-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 bg-slate-900/30">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-8 text-center text-slate-400">
                  <EmptyState message="No matching replenishment candidates found in this queue slice." />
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
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors group focus:outline-none focus:bg-slate-800/70"
                  >
                    {/* SKU / Name */}
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-200 group-hover:text-blue-400 transition-colors">
                        {item.product_name}
                      </div>
                      <span className="font-mono text-[10px] text-slate-500">
                        SKU: {item.product_id}
                      </span>
                    </td>

                    {/* Category */}
                    <td className="py-2.5 px-3 text-slate-300">{item.sport_category}</td>

                    {/* Brand */}
                    <td className="py-2.5 px-3 text-slate-300">{item.brand}</td>

                    {/* Stock */}
                    <td className="py-2.5 px-3 text-right font-semibold text-rose-400">
                      {item.current_stock}
                    </td>

                    {/* Reorder Point */}
                    <td className="py-2.5 px-3 text-right text-slate-300">
                      {item.reorder_level}
                    </td>

                    {/* Stock Gap */}
                    <td className="py-2.5 px-3 text-right font-medium text-amber-400">
                      +{item.stock_gap}
                    </td>

                    {/* Replenishment Qty */}
                    <td className="py-2.5 px-3 text-right font-semibold text-emerald-400">
                      {item.required_replenishment_units}
                    </td>

                    {/* Priority Badge */}
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border ${
                          isCrit
                            ? 'bg-rose-500/10 text-rose-300 border-rose-500/20'
                            : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                        }`}
                      >
                        {isCrit ? 'Critical Expedite' : 'Standard Reorder'}
                      </span>
                    </td>

                    {/* Demand Tier */}
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                          item.is_zero_demand
                            ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {item.is_zero_demand ? 'Zero (Anomaly)' : item.demand_tier}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSku(item.product_id);
                        }}
                        aria-label={`View dossier for ${item.product_name}`}
                        className="p-1 rounded bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white transition-colors"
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
      <div className="flex items-center gap-2 text-[11px] text-slate-400 px-3 py-2 bg-slate-900/40 rounded-lg border border-slate-800">
        <Info className="w-3.5 h-3.5 text-blue-400 shrink-0" />
        <span>
          <strong className="text-slate-300">Operational Disclaimer:</strong> Replenishment quantities are rule-based estimates derived from current stock and reorder thresholds via <code className="text-slate-300">Q = max(0, 2R − S)</code>. Supplier lead times, procurement costs, demand variability, and purchase-order batch constraints are unavailable.
        </span>
      </div>
    </div>
  );
}
