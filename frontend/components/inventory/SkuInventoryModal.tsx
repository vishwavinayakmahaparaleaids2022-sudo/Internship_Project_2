'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Package,
  Layers,
  Building2,
  Tag,
  Star,
  RefreshCw,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  ClockAlert,
  IndianRupee,
  Activity,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils/formatting';
import { fetchSkuInventoryDetail } from '@/lib/api/inventory';
import type { SkuInventoryDetailResponse } from '@/types/api';
import LoadingSkeleton from '@/components/ui/LoadingSkeleton';

interface SkuInventoryModalProps {
  productId: number | null;
  onClose: () => void;
}

const PRIORITY_BADGES: Record<string, string> = {
  CRITICAL_EXPEDITE: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
  REORDER_STANDARD: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  HEALTHY: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  OVERSTOCKED: 'bg-purple-500/10 text-purple-300 border-purple-500/30',
  ZERO_DEMAND_REVIEW: 'bg-slate-800 text-slate-300 border-slate-700',
};

const ABC_BADGES: Record<string, string> = {
  A: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  B: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  C: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
};

export default function SkuInventoryModal({ productId, onClose }: SkuInventoryModalProps) {
  const [data, setData] = useState<SkuInventoryDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return;

    // Lock body scroll
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    const loadDetail = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchSkuInventoryDetail(productId);
        setData(res);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load SKU inventory details');
      } finally {
        setLoading(false);
      }
    };

    loadDetail();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [productId, onClose]);

  if (!productId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sku-modal-title"
    >
      <div
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="sku-modal-title" className="text-lg font-bold text-slate-100">
                  {data ? data.product_name : `Product ${productId}`}
                </h3>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  SKU: {productId}
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                <span>{data?.sport_category || '...'}</span>
                <span>•</span>
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                <span>{data?.brand || '...'}</span>
                <span>•</span>
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>{data?.rating.toFixed(1) || '0.0'}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close SKU dossier"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="space-y-4 py-8">
            <LoadingSkeleton rows={4} />
          </div>
        ) : error || !data ? (
          <div className="p-6 text-center text-rose-400 bg-rose-500/10 rounded-xl border border-rose-500/20">
            <AlertCircle className="w-8 h-8 mx-auto mb-2" />
            <p className="font-semibold">{error || 'SKU inventory record not found.'}</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Classification Badges */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-md font-semibold border ${
                  PRIORITY_BADGES[data.replenishment_priority] || 'bg-slate-800 text-slate-300'
                }`}
              >
                SCM: {data.replenishment_priority.replace('_', ' ')}
              </span>

              <span
                className={`px-2.5 py-1 rounded-md font-semibold border ${
                  ABC_BADGES[data.abc_classification] || 'bg-slate-800 text-slate-300'
                }`}
              >
                ABC: Class {data.abc_classification}
              </span>

              <span className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
                Demand: {data.demand_tier}
              </span>

              {data.is_low_stock && (
                <span className="px-2.5 py-1 rounded-md bg-rose-500/10 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Low-Stock Alert
                </span>
              )}
            </div>

            {/* Deterministic Business Explanation Box */}
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/80 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <HelpCircle className="w-4 h-4 text-blue-400" />
                <span>Deterministic SCM Classification Logic</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed pl-6">
                {data.status_reason}
              </p>
            </div>

            {/* Core Inventory Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-800/60 border border-slate-700/60 space-y-1">
                <span className="text-slate-400">Current Stock</span>
                <p className={`text-base font-bold ${data.is_low_stock ? 'text-rose-400' : 'text-slate-100'}`}>
                  {formatNumber(data.current_stock)} units
                </p>
                <span className="text-[10px] text-slate-500">Warehouse physical</span>
              </div>

              <div className="p-3 rounded-lg bg-slate-800/60 border border-slate-700/60 space-y-1">
                <span className="text-slate-400">Reorder Safety Level</span>
                <p className="text-base font-bold text-slate-100">
                  {data.reorder_level} units
                </p>
                <span className="text-[10px] text-slate-500">Threshold point</span>
              </div>

              <div className="p-3 rounded-lg bg-slate-800/60 border border-slate-700/60 space-y-1">
                <span className="text-slate-400">Immediate Stock Gap</span>
                <p className="text-base font-bold text-amber-400">
                  {data.stock_gap > 0 ? `+${data.stock_gap} units` : '0 units'}
                </p>
                <span className="text-[10px] text-slate-500">Deficit below safety</span>
              </div>

              <div className="p-3 rounded-lg bg-slate-800/60 border border-slate-700/60 space-y-1">
                <span className="text-slate-400">Replenish Mandate</span>
                <p className="text-base font-bold text-emerald-400">
                  {data.required_replenishment_units > 0
                    ? `+${data.required_replenishment_units} units`
                    : '0 units'}
                </p>
                <span className="text-[10px] text-slate-500">Target to reach 2R</span>
              </div>
            </div>

            {/* Commercial & Velocity Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-800/40 border border-slate-800 space-y-1">
                <span className="text-slate-400">Catalog Price</span>
                <p className="text-sm font-semibold text-slate-100">
                  {formatCurrency(data.price)}
                </p>
                <span className="text-[10px] text-slate-500">{data.discount_pct}% discount</span>
              </div>

              <div className="p-3 rounded-lg bg-slate-800/40 border border-slate-800 space-y-1">
                <span className="text-slate-400">Units Sold (243d)</span>
                <p className="text-sm font-semibold text-slate-100">
                  {data.total_units_sold} units
                </p>
                <span className="text-[10px] text-slate-500">{data.units_per_day.toFixed(3)} units/day</span>
              </div>

              <div className="p-3 rounded-lg bg-slate-800/40 border border-slate-800 space-y-1">
                <span className="text-slate-400">Stockout Risk (SVI)</span>
                <p className={`text-sm font-semibold font-mono ${data.stockout_vulnerability_index >= 0.5 ? 'text-rose-400' : 'text-slate-100'}`}>
                  {data.stockout_vulnerability_index.toFixed(2)}
                </p>
                <span className="text-[10px] text-slate-500">0.0=safe, 1.0=deficit</span>
              </div>

              <div className="p-3 rounded-lg bg-slate-800/40 border border-slate-800 space-y-1">
                <span className="text-slate-400">Days of Supply (DOI)</span>
                <p className="text-sm font-semibold text-slate-100">
                  {data.days_of_inventory_supply !== null
                    ? `${data.days_of_inventory_supply.toFixed(0)} days`
                    : 'N/A'}
                </p>
                <span className="text-[10px] text-slate-500">
                  {data.days_of_inventory_supply !== null ? 'At sales velocity' : 'Zero demand observed'}
                </span>
              </div>
            </div>

            {/* Monetary Exposure Callout */}
            <div className="p-3 rounded-lg bg-slate-800/30 border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400">Retail Inventory Capital Exposure:</span>
              <span className="font-semibold text-emerald-400 font-mono text-sm">
                {formatCurrency(data.retail_inventory_value)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
