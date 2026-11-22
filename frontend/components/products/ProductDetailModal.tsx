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
  CRITICAL_EXPEDITE: { label: 'Critical Expedite', bg: 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]', icon: AlertOctagon },
  REORDER_STANDARD: { label: 'Standard Reorder', bg: 'bg-[#F9F5EC] text-[#7A5B30] border-[#E5D7B8]', icon: AlertTriangle },
  HEALTHY: { label: 'Healthy Stock', bg: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]', icon: ShieldCheck },
  OVERSTOCKED: { label: 'Overstocked', bg: 'bg-[#F0F4EE] text-[#4A5D44] border-[#CAD8C5]', icon: Layers },
  ZERO_DEMAND_REVIEW: { label: 'Zero-Demand Review', bg: 'bg-[#F4F3F0] text-[#52564E] border-[#D8D4CC]', icon: Clock },
};

const ABC_BADGES: Record<string, string> = {
  A: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
  B: 'bg-[#F4F6F1] text-[#7E8F6A] border-[#CAD8C5]',
  C: 'bg-[#F7F6F0] text-[#787D74] border-[#E2DDD2]',
};

const TIER_BADGES: Record<string, string> = {
  Zero: 'bg-[#F7F6F0] text-[#787D74] border-[#E2DDD2]',
  Low: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
  Moderate: 'bg-[#F0F4EE] text-[#4A5D44] border-[#CAD8C5]',
  High: 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]',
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in"
    >
      <div
        className="bg-white border border-[#E2DDD2] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl p-6 text-[#333831]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-[#EDE8DF]">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-[#F7F6F0] border border-[#EAE6DC] text-[#787D74]">
                SKU #{product.product_id}
              </span>
              <span className={`text-xs px-2.5 py-0.5 rounded-full border font-semibold ${ABC_BADGES[product.abc_classification] || ABC_BADGES.C}`}>
                Class {product.abc_classification}
              </span>
              <span className={`text-xs px-2.5 py-0.5 rounded-full border font-semibold ${TIER_BADGES[product.demand_tier] || TIER_BADGES.Low}`}>
                {product.demand_tier} Demand
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#333831]">{product.product_name}</h2>
            <p className="text-xs text-[#787D74] mt-0.5">
              {product.sport_category} | Brand: <span className="text-[#333831] font-semibold">{product.brand}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#787D74] hover:text-[#333831] rounded-lg hover:bg-[#F7F6F0] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="py-4 space-y-5">
          {/* Section: SCM & Inventory Health */}
          <div>
            <h3 className="text-xs font-semibold text-[#526044] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <PrioIcon className="w-4 h-4 text-[#526044]" />
              SCM Inventory Health & Replenishment
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
                <p className="text-[10px] text-[#787D74] uppercase tracking-wider font-medium">Current Stock</p>
                <p className="text-sm font-bold text-[#333831] mt-0.5">{formatNumber(product.current_stock)} units</p>
                <p className="text-[10px] text-[#787D74] mt-0.5">Reorder Pt: {product.reorder_level}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
                <p className="text-[10px] text-[#787D74] uppercase tracking-wider font-medium">Replenish Needed</p>
                <p className="text-sm font-bold text-[#C88E72] mt-0.5">
                  {formatNumber(product.required_replenishment_units)} units
                </p>
                <p className="text-[10px] text-[#787D74] mt-0.5">
                  {product.is_low_stock ? 'Low Stock Deficit' : 'Buffer Adequate'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
                <p className="text-[10px] text-[#787D74] uppercase tracking-wider font-medium">Vulnerability (SVI)</p>
                <p className="text-sm font-bold text-[#333831] mt-0.5">{product.stockout_vulnerability_index.toFixed(4)}</p>
                <p className="text-[10px] text-[#787D74] mt-0.5">Scale: 0 (safe) - 1.0</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
                <p className="text-[10px] text-[#787D74] uppercase tracking-wider font-medium">Days of Supply (DOI)</p>
                <p className="text-sm font-bold text-[#333831] mt-0.5">
                  {product.days_of_inventory_supply !== null ? `${product.days_of_inventory_supply} days` : 'Undefined'}
                </p>
                <p className="text-[10px] text-[#787D74] mt-0.5">{product.doi_status}</p>
              </div>
            </div>

            {/* SCM Priority Banner */}
            <div className={`mt-2.5 p-3 rounded-lg border flex items-center justify-between text-xs ${prioMeta.bg}`}>
              <div className="flex items-center gap-2">
                <PrioIcon className="w-4 h-4 shrink-0" />
                <span className="font-semibold">Replenishment Priority: {prioMeta.label}</span>
              </div>
              <span className="font-mono text-[11px] font-medium">
                {product.is_low_stock ? 'Action Required' : 'Monitored'}
              </span>
            </div>
          </div>

          {/* Section: Commercial Demand Analytics */}
          <div>
            <h3 className="text-xs font-semibold text-[#526044] uppercase tracking-wider mb-2.5">
              Observed Commercial Sales Velocity (243-Day Window)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
                <p className="text-[10px] text-[#787D74] uppercase tracking-wider font-medium">Gross Sales</p>
                <p className="text-sm font-bold text-[#526044] mt-0.5">{formatCurrency(product.total_gross_revenue)}</p>
                <p className="text-[10px] text-[#787D74] mt-0.5">Share: {formatPercent(product.revenue_contribution_pct)}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
                <p className="text-[10px] text-[#787D74] uppercase tracking-wider font-medium">Orders & Units</p>
                <p className="text-sm font-bold text-[#333831] mt-0.5">
                  {formatNumber(product.total_orders)} ord / {formatNumber(product.total_units_sold)} qty
                </p>
                <p className="text-[10px] text-[#787D74] mt-0.5">ASP: {formatCurrency(product.average_selling_price)}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
                <p className="text-[10px] text-[#787D74] uppercase tracking-wider font-medium">Daily Demand Velocity</p>
                <p className="text-sm font-bold text-[#333831] mt-0.5">{product.units_per_day.toFixed(3)} units/day</p>
                <p className="text-[10px] text-[#787D74] mt-0.5">{product.units_per_month.toFixed(1)} units/month</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
                <p className="text-[10px] text-[#787D74] uppercase tracking-wider font-medium">Price & Rating</p>
                <p className="text-sm font-bold text-[#333831] mt-0.5">{formatCurrency(product.price)}</p>
                <p className="text-[10px] text-[#787D74] mt-0.5">★ {product.rating} | Disc: {formatPercent(product.discount_pct * 100)}</p>
              </div>
            </div>
          </div>

          {/* Section: ML Classifier Prediction Comparison */}
          <div className="p-3.5 rounded-lg bg-[#FAF8F5] border border-[#E2DDD2] text-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-[#333831] flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#526044]" />
                Experimental ML Model Comparison
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FAF6EE] text-[#7A5B30] border border-[#E8DEC8] font-medium">
                Research Only
              </span>
            </div>
            {loadingMl ? (
              <p className="text-[#787D74] text-xs italic">Evaluating Random Forest inference...</p>
            ) : mlPrediction ? (
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[#787D74]">Observed Ground Truth:</span>
                  <span className="font-bold text-[#333831]">{product.demand_tier} Demand ({product.total_orders} orders)</span>
                </div>
                <div className="flex items-center justify-between text-xs mb-2.5">
                  <span className="text-[#787D74]">ML Predicted Tier:</span>
                  <span className="font-bold text-[#B58A63]">
                    {mlPrediction.predicted_tier} Demand ({formatPercent(mlPrediction.confidence * 100)} conf)
                  </span>
                </div>
                <div className="space-y-1">
                  {Object.entries(mlPrediction.tier_probabilities).map(([tName, prob]) => (
                    <div key={tName} className="flex items-center gap-2 text-[11px]">
                      <span className="w-16 text-[#787D74] text-right font-medium">{tName}:</span>
                      <div className="flex-1 h-1.5 bg-[#EAE6DC] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#7E8F6A] rounded-full"
                          style={{ width: `${prob * 100}%` }}
                        />
                      </div>
                      <span className="w-10 text-[#333831] font-mono text-right">{formatPercent(prob * 100)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-[#787D74] text-xs italic">ML model prediction unavailable.</p>
            )}
            <p className="text-[10px] text-[#787D74] italic mt-2.5 border-t border-[#EDE8DF] pt-1.5">
              * Note: ML model achieves 24.4% CV accuracy due to SKU sparsity; deterministic observed tier is authoritative.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-[#EDE8DF] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[#333831] hover:text-[#526044] bg-[#F7F6F0] hover:bg-[#EAE6DC] border border-[#E2DDD2] rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
