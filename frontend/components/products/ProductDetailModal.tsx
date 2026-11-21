'use client';

import { useState, useEffect } from 'react';
import { X, ShieldCheck, AlertTriangle, AlertOctagon, Layers, Clock, Cpu } from 'lucide-react';
import type { ProductDemandItem, DemandTierPredictionResponse } from '@/types/api';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils/formatting';
import { predictDemandTier } from '@/lib/api/demand';

interface ProductDetailModalProps {
  product: ProductDemandItem | null;
  onClose: () => void;
}

const PRIORITY_BADGES: Record<string, { label: string; bg: string; icon: typeof ShieldCheck }> = {
  CRITICAL_EXPEDITE: { label: 'Critical Expedite', bg: 'bg-rose-500/10 text-rose-400 border-rose-500/20', icon: AlertOctagon },
  REORDER_STANDARD: { label: 'Standard Reorder', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: AlertTriangle },
  HEALTHY: { label: 'Healthy Stock', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', icon: ShieldCheck },
  OVERSTOCKED: { label: 'Overstocked', bg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20', icon: Layers },
  ZERO_DEMAND_REVIEW: { label: 'Zero-Demand Review', bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20', icon: Clock },
};

const ABC_BADGES: Record<string, string> = {
  A: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  B: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  C: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
};

const TIER_BADGES: Record<string, string> = {
  Zero: 'bg-slate-700/40 text-slate-300 border-slate-600',
  Low: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  Moderate: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  High: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
};

export default function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  const [mlPrediction, setMlPrediction] = useState<DemandTierPredictionResponse | null>(null);
  const [loadingMl, setLoadingMl] = useState(false);

  useEffect(() => {
    if (!product) return;
    setMlPrediction(null);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    const fetchMl = async () => {
      setLoadingMl(true);
      try {
        const res = await predictDemandTier({
          sport_category: product.sport_category,
          brand: product.brand,
          price: product.price,
          discount_pct: product.discount_pct,
          rating: product.rating,
        });
        setMlPrediction(res);
      } catch {
        // Silently handle simulation error in modal
      } finally {
        setLoadingMl(false);
      }
    };

    fetchMl();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const prioMeta = PRIORITY_BADGES[product.replenishment_priority] || PRIORITY_BADGES.HEALTHY;
  const PrioIcon = prioMeta.icon;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
    >
      <div
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                SKU #{product.product_id}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded border font-medium ${ABC_BADGES[product.abc_classification] || ABC_BADGES.C}`}>
                Class {product.abc_classification}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded border font-medium ${TIER_BADGES[product.demand_tier] || TIER_BADGES.Low}`}>
                {product.demand_tier} Demand
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-100">{product.product_name}</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {product.sport_category} | Brand: <span className="text-slate-200 font-medium">{product.brand}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="py-4 space-y-5">
          {/* Section: SCM & Inventory Health */}
          <div>
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <PrioIcon className="w-4 h-4 text-blue-400" />
              SCM Inventory Health & Replenishment
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/50">
                <p className="text-[10px] text-slate-400">Current Stock</p>
                <p className="text-sm font-bold text-slate-100 mt-0.5">{formatNumber(product.current_stock)} units</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Reorder Pt: {product.reorder_level}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/50">
                <p className="text-[10px] text-slate-400">Replenish Needed</p>
                <p className="text-sm font-bold text-rose-400 mt-0.5">
                  {formatNumber(product.required_replenishment_units)} units
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {product.is_low_stock ? 'Low Stock Deficit' : 'Buffer Adequate'}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/50">
                <p className="text-[10px] text-slate-400">Vulnerability (SVI)</p>
                <p className="text-sm font-bold text-slate-100 mt-0.5">{product.stockout_vulnerability_index.toFixed(4)}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Scale: 0 (safe) - 1.0</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/50">
                <p className="text-[10px] text-slate-400">Days of Supply (DOI)</p>
                <p className="text-sm font-bold text-slate-100 mt-0.5">
                  {product.days_of_inventory_supply !== null ? `${product.days_of_inventory_supply} days` : 'Undefined'}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">{product.doi_status}</p>
              </div>
            </div>

            {/* SCM Priority Banner */}
            <div className={`mt-2.5 p-2.5 rounded-lg border flex items-center justify-between text-xs ${prioMeta.bg}`}>
              <div className="flex items-center gap-2">
                <PrioIcon className="w-4 h-4 shrink-0" />
                <span className="font-semibold">Replenishment Priority: {prioMeta.label}</span>
              </div>
              <span className="font-mono text-[11px]">
                {product.is_low_stock ? 'Action Required' : 'Monitored'}
              </span>
            </div>
          </div>

          {/* Section: Commercial Demand Analytics */}
          <div>
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5">
              Observed Commercial Sales Velocity (243-Day Window)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/50">
                <p className="text-[10px] text-slate-400">Gross Sales</p>
                <p className="text-sm font-bold text-emerald-400 mt-0.5">{formatCurrency(product.total_gross_revenue)}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Share: {formatPercent(product.revenue_contribution_pct)}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/50">
                <p className="text-[10px] text-slate-400">Orders & Units</p>
                <p className="text-sm font-bold text-slate-100 mt-0.5">
                  {formatNumber(product.total_orders)} ord / {formatNumber(product.total_units_sold)} qty
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">ASP: {formatCurrency(product.average_selling_price)}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/50">
                <p className="text-[10px] text-slate-400">Daily Demand Velocity</p>
                <p className="text-sm font-bold text-slate-100 mt-0.5">{product.units_per_day.toFixed(3)} units/day</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{product.units_per_month.toFixed(1)} units/month</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/50">
                <p className="text-[10px] text-slate-400">Catalog Price & Rating</p>
                <p className="text-sm font-bold text-slate-100 mt-0.5">{formatCurrency(product.price)}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">★ {product.rating} | Disc: {formatPercent(product.discount_pct * 100)}</p>
              </div>
            </div>
          </div>

          {/* Section: ML Classifier Prediction Comparison */}
          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-amber-400" />
                Experimental ML Model Comparison
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium">
                Research Only
              </span>
            </div>
            {loadingMl ? (
              <p className="text-slate-500 text-xs italic">Evaluating Random Forest inference...</p>
            ) : mlPrediction ? (
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-slate-400">Observed Ground Truth:</span>
                  <span className="font-bold text-slate-200">{product.demand_tier} Demand ({product.total_orders} orders)</span>
                </div>
                <div className="flex items-center justify-between text-xs mb-2.5">
                  <span className="text-slate-400">ML Predicted Tier:</span>
                  <span className="font-bold text-amber-400">
                    {mlPrediction.predicted_tier} Demand ({formatPercent(mlPrediction.confidence * 100)} conf)
                  </span>
                </div>
                <div className="space-y-1">
                  {Object.entries(mlPrediction.tier_probabilities).map(([tName, prob]) => (
                    <div key={tName} className="flex items-center gap-2 text-[10px]">
                      <span className="w-14 text-slate-400 text-right">{tName}:</span>
                      <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${prob * 100}%` }}
                        />
                      </div>
                      <span className="w-10 text-slate-300 font-mono text-right">{formatPercent(prob * 100)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-slate-500 text-xs italic">ML model prediction unavailable.</p>
            )}
            <p className="text-[10px] text-slate-500 italic mt-2.5 border-t border-slate-800/80 pt-1.5">
              * Note: ML model achieves 24.4% CV accuracy due to SKU sparsity; deterministic observed tier is authoritative.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
