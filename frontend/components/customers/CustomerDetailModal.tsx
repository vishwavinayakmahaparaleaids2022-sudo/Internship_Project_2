'use client';

import { useState, useEffect } from 'react';
import {
  X,
  User,
  ShoppingBag,
  Package,
  Truck,
  Calendar,
  CreditCard,
  MapPin,
  Clock,
  Crown,
  Tag,
  Star,
  AlertCircle,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils/formatting';
import { fetchCustomerDetail } from '@/lib/api/customers';
import type { CustomerDetailResponse } from '@/types/api';
import LoadingSkeleton from '@/components/ui/LoadingSkeleton';

interface CustomerDetailModalProps {
  customerId: number | null;
  onClose: () => void;
}

const TIER_BADGES: Record<string, string> = {
  VIP: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  'Mid-Tier': 'bg-sky-500/10 text-sky-400 border-sky-500/30',
  Core: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
};

const SEGMENT_BADGES: Record<string, string> = {
  Regular: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  New: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  Occasional: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  Premium: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
};

const STATUS_BADGES: Record<string, string> = {
  Delivered: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Shipped: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  Processing: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  Cancelled: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  Returned: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
};

export default function CustomerDetailModal({ customerId, onClose }: CustomerDetailModalProps) {
  const [data, setData] = useState<CustomerDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!customerId) return;

    // Lock body scroll while modal is active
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
        const res = await fetchCustomerDetail(customerId);
        setData(res);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load customer profile');
      } finally {
        setLoading(false);
      }
    };

    loadDetail();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [customerId, onClose]);

  if (!customerId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-modal-title"
    >
      <div
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <User className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="customer-modal-title" className="text-lg font-bold text-slate-100">
                  {data ? data.customer_name : `Customer ${customerId}`}
                </h3>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  ID: {customerId}
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-blue-400" />
                <span>{data?.city || 'Loading location...'}</span>
                <span>•</span>
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Registered: {data?.registration_date || '—'}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close customer dossier"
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
            <p className="font-semibold">{error || 'Customer not found.'}</p>
          </div>
        ) : (
          <>
            {/* Segmentation Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/60 flex flex-col justify-between">
                <span className="text-[11px] text-slate-400 uppercase tracking-wider block">
                  Spend Tier
                </span>
                <span
                  className={`mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                    data.value_tier.includes('VIP')
                      ? TIER_BADGES['VIP']
                      : data.value_tier.includes('Mid')
                      ? TIER_BADGES['Mid-Tier']
                      : TIER_BADGES['Core']
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  {data.value_tier}
                </span>
              </div>

              <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/60 flex flex-col justify-between">
                <span className="text-[11px] text-slate-400 uppercase tracking-wider block">
                  Catalog Segment
                </span>
                <span
                  className={`mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                    SEGMENT_BADGES[data.customer_segment] ||
                    'bg-slate-800 text-slate-200 border-slate-700'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  {data.customer_segment}
                </span>
              </div>

              <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/60 flex flex-col justify-between">
                <span className="text-[11px] text-slate-400 uppercase tracking-wider block">
                  Demographic Profile
                </span>
                <span className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  <User className="w-3.5 h-3.5" />
                  {data.customer_profile}
                </span>
              </div>
            </div>

            {/* Order & Transaction Details */}
            <div className="p-4 bg-slate-800/30 rounded-xl border border-slate-700/60 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-emerald-400" />
                  <span>Order Commercial Details</span>
                </h4>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-medium border ${
                    STATUS_BADGES[data.order_status] || 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {data.order_status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block">Order ID</span>
                  <span className="font-mono text-slate-200">#{data.order_id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Order Date</span>
                  <span className="text-slate-200">{data.order_date}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Gross Spend</span>
                  <span className="font-semibold text-emerald-400 text-sm">
                    {formatCurrency(data.order_amount)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Basket Units</span>
                  <span className="font-semibold text-slate-200">{data.quantity} units</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block">Payment Method</span>
                  <span className="text-slate-200 flex items-center gap-1">
                    <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                    {data.payment_method}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Elapsed Recency</span>
                  <span className="text-slate-200 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-blue-400" />
                    {data.days_since_order} days ago
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Recency Cohort</span>
                  <span className="text-slate-200 font-medium">{data.recency_cohort}</span>
                </div>
              </div>
            </div>

            {/* Product Purchased */}
            <div className="p-4 bg-slate-800/30 rounded-xl border border-slate-700/60 space-y-2">
              <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <Package className="w-4 h-4 text-cyan-400" />
                <span>Purchased Product SKU</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-slate-800 text-xs items-center">
                <div className="sm:col-span-6">
                  <span className="font-medium text-slate-100 block">
                    {data.product.product_name}
                  </span>
                  <span className="text-slate-400 text-[11px]">
                    SKU #{data.product.product_id} • {data.product.brand} • {data.product.sport_category}
                  </span>
                </div>
                <div className="sm:col-span-3">
                  <span className="text-slate-400 block">Catalog Price</span>
                  <span className="font-medium text-slate-200">
                    {formatCurrency(data.product.catalog_price)}
                  </span>
                  {data.product.discount_pct > 0 && (
                    <span className="text-[10px] text-emerald-400 block">
                      {data.product.discount_pct}% Discount
                    </span>
                  )}
                </div>
                <div className="sm:col-span-3">
                  <span className="text-slate-400 block">Rating</span>
                  <span className="font-medium text-amber-400 flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    {data.product.rating} / 5.0
                  </span>
                </div>
              </div>
            </div>

            {/* Shipping Details */}
            {data.shipping && (
              <div className="p-4 bg-slate-800/30 rounded-xl border border-slate-700/60 space-y-2">
                <h4 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-blue-400" />
                  <span>Logistics & Fulfillment</span>
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-400 block">Method</span>
                    <span className="text-slate-200">{data.shipping.shipping_method}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Shipping Cost</span>
                    <span className="text-slate-200">{formatCurrency(data.shipping.shipping_cost)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Delivery Delay</span>
                    <span
                      className={`font-semibold ${
                        data.shipping.delivery_delay_days > 0
                          ? 'text-rose-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {data.shipping.delivery_delay_days > 0
                        ? `+${data.shipping.delivery_delay_days} days late`
                        : 'On-time delivery'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Delay Prediction (ML)</span>
                    <span className="text-slate-200 font-mono text-[11px]">
                      {data.shipping.delay_prediction}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="flex justify-end pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors"
          >
            Close Dossier
          </button>
        </div>
      </div>
    </div>
  );
}
