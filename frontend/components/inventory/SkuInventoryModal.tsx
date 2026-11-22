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
  CRITICAL_EXPEDITE: 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]',
  REORDER_STANDARD: 'bg-[#F9F5EC] text-[#7A5B30] border-[#E5D7B8]',
  HEALTHY: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
  OVERSTOCKED: 'bg-[#F0F4EE] text-[#4A5D44] border-[#CAD8C5]',
  ZERO_DEMAND_REVIEW: 'bg-[#F4F3F0] text-[#52564E] border-[#D8D4CC]',
};

const ABC_BADGES: Record<string, string> = {
  A: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
  B: 'bg-[#F4F6F1] text-[#7E8F6A] border-[#CAD8C5]',
  C: 'bg-[#FAF8F5] text-[#787D74] border-[#E2DDD2]',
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sku-modal-title"
    >
      <div
        className="bg-white border border-[#E2DDD2] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl p-6 space-y-6 text-[#333831]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#EDE8DF] pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#E8EDE4] text-[#526044] border border-[#CAD8C5]">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="sku-modal-title" className="text-lg font-bold text-[#333831]">
                  {data ? data.product_name : `Product ${productId}`}
                </h3>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-[#F7F6F0] text-[#787D74] border border-[#EAE6DC]">
                  SKU: #{productId}
                </span>
              </div>
              <p className="text-xs text-[#787D74] flex items-center gap-2 mt-0.5">
                <Layers className="w-3.5 h-3.5 text-[#526044]" />
                <span className="font-medium text-[#333831]">{data?.sport_category || '...'}</span>
                <span>•</span>
                <Building2 className="w-3.5 h-3.5 text-[#787D74]" />
                <span>{data?.brand || '...'}</span>
                <span>•</span>
                <Star className="w-3.5 h-3.5 text-[#B58A63] fill-[#B58A63]" />
                <span>{data?.rating.toFixed(1) || '0.0'}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close SKU dossier"
            className="p-1.5 rounded-lg text-[#787D74] hover:text-[#333831] hover:bg-[#F7F6F0] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="space-y-4 py-8">
            <LoadingSkeleton rows={4} />
          </div>
        ) : error || !data ? (
          <div className="p-6 text-center text-[#C88E72] bg-[#FBF1EC] rounded-xl border border-[#E8C2B3]">
            <AlertCircle className="w-8 h-8 mx-auto mb-2" />
            <p className="font-semibold">{error || 'SKU inventory record not found.'}</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Classification Badges */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-full font-semibold border ${
                  PRIORITY_BADGES[data.replenishment_priority] || 'bg-[#F7F6F0] text-[#787D74]'
                }`}
              >
                SCM: {data.replenishment_priority.replace('_', ' ')}
              </span>

              <span
                className={`px-2.5 py-1 rounded-full font-semibold border ${
                  ABC_BADGES[data.abc_classification] || 'bg-[#F7F6F0] text-[#787D74]'
                }`}
              >
                ABC: Class {data.abc_classification}
              </span>

              <span className="px-2.5 py-1 rounded-full bg-[#F7F6F0] text-[#787D74] border border-[#E2DDD2]">
                Demand: {data.demand_tier}
              </span>

              {data.is_low_stock && (
                <span className="px-2.5 py-1 rounded-full bg-[#FBF1EC] text-[#9A4B2C] border border-[#E8C2B3] flex items-center gap-1 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Low-Stock Deficit
                </span>
              )}
            </div>

            {/* Deterministic Business Explanation Box */}
            <div className="p-4 rounded-xl border border-[#E2DDD2] bg-[#FAF8F5] space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#526044]">
                <HelpCircle className="w-4 h-4" />
                <span>Deterministic SCM Classification Logic</span>
              </div>
              <p className="text-xs text-[#333831] leading-relaxed pl-6">
                {data.status_reason}
              </p>
            </div>

            {/* Core Inventory Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC] space-y-1">
                <span className="text-[#787D74] font-medium uppercase text-[10px]">Current Stock</span>
                <p className={`text-base font-bold ${data.is_low_stock ? 'text-[#C88E72]' : 'text-[#333831]'}`}>
                  {formatNumber(data.current_stock)} units
                </p>
                <span className="text-[10px] text-[#787D74]">Warehouse physical</span>
              </div>

              <div className="p-3.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC] space-y-1">
                <span className="text-[#787D74] font-medium uppercase text-[10px]">Reorder Safety Point</span>
                <p className="text-base font-bold text-[#333831]">
                  {formatNumber(data.reorder_level)} units
                </p>
                <span className="text-[10px] text-[#787D74]">Safety stock floor</span>
              </div>

              <div className="p-3.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC] space-y-1">
                <span className="text-[#787D74] font-medium uppercase text-[10px]">Stock Gap</span>
                <p className={`text-base font-bold ${data.stock_gap > 0 ? 'text-[#B58A63]' : 'text-[#526044]'}`}>
                  {data.stock_gap > 0 ? `+${data.stock_gap} units` : '0 units'}
                </p>
                <span className="text-[10px] text-[#787D74]">Immediate deficit</span>
              </div>

              <div className="p-3.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC] space-y-1">
                <span className="text-[#787D74] font-medium uppercase text-[10px]">Replenish (2R-S)</span>
                <p className={`text-base font-bold ${data.required_replenishment_units > 0 ? 'text-[#526044]' : 'text-[#787D74]'}`}>
                  {data.required_replenishment_units > 0 ? `+${data.required_replenishment_units} units` : '0 units'}
                </p>
                <span className="text-[10px] text-[#787D74]">Standard order mandate</span>
              </div>
            </div>

            {/* SVI and DOI Risk Section */}
            <div className="p-4 bg-[#F7F6F0] rounded-xl border border-[#EAE6DC] space-y-3">
              <h4 className="text-sm font-semibold text-[#333831] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#526044]" />
                <span>Vulnerability & Coverage Indices</span>
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2.5 border-t border-[#EDE8DF] text-xs">
                <div>
                  <span className="text-[#787D74] block">SVI Risk Index</span>
                  <span className="text-sm font-bold text-[#333831] font-mono">
                    {data.stockout_vulnerability_index.toFixed(4)}
                  </span>
                  <span className="text-[10px] text-[#787D74] block mt-0.5">Scale: 0.0 – 1.0</span>
                </div>

                <div>
                  <span className="text-[#787D74] block">Days of Supply (DOI)</span>
                  <span className="text-sm font-bold text-[#333831]">
                    {data.days_of_inventory_supply !== null
                      ? `${data.days_of_inventory_supply} days`
                      : 'Undefined'}
                  </span>
                  <span className="text-[10px] text-[#526044] block mt-0.5">{data.doi_status}</span>
                </div>

                <div>
                  <span className="text-[#787D74] block">Daily Sales Rate</span>
                  <span className="text-sm font-bold text-[#333831]">
                    {data.units_per_day.toFixed(3)}/day
                  </span>
                  <span className="text-[10px] text-[#787D74] block mt-0.5">
                    {(data.units_per_day * 30).toFixed(1)}/month
                  </span>
                </div>

                <div>
                  <span className="text-[#787D74] block">Retail Stock Value</span>
                  <span className="text-sm font-bold text-[#526044]">
                    {formatCurrency(data.current_stock * data.price)}
                  </span>
                  <span className="text-[10px] text-[#787D74] block mt-0.5">
                    @ {formatCurrency(data.price)}/unit
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end pt-2 border-t border-[#EDE8DF]">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#F7F6F0] hover:bg-[#EAE6DC] border border-[#E2DDD2] text-[#333831] hover:text-[#526044] text-xs font-semibold rounded-lg transition-colors"
          >
            Close Dossier
          </button>
        </div>
      </div>
    </div>
  );
}
