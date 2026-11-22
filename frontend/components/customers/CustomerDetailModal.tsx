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
  VIP: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
  'Mid-Tier': 'bg-[#F4F6F1] text-[#7E8F6A] border-[#CAD8C5]',
  Core: 'bg-[#F7F6F0] text-[#787D74] border-[#E2DDD2]',
};

const SEGMENT_BADGES: Record<string, string> = {
  Regular: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
  New: 'bg-[#F4F6F1] text-[#7E8F6A] border-[#CAD8C5]',
  Occasional: 'bg-[#FAF8F5] text-[#7A5B30] border-[#E5D7B8]',
  Premium: 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]',
};

const STATUS_BADGES: Record<string, string> = {
  Delivered: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
  Shipped: 'bg-[#F4F6F1] text-[#7E8F6A] border-[#CAD8C5]',
  Processing: 'bg-[#FAF8F5] text-[#7A5B30] border-[#E5D7B8]',
  Cancelled: 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]',
  Returned: 'bg-[#F7F6F0] text-[#787D74] border-[#E2DDD2]',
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-modal-title"
    >
      <div
        className="bg-white border border-[#E2DDD2] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl p-6 space-y-6 text-[#333831]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#EDE8DF] pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#E8EDE4] text-[#526044] border border-[#CAD8C5]">
              <User className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="customer-modal-title" className="text-lg font-bold text-[#333831]">
                  {data ? data.customer_name : `Customer ${customerId}`}
                </h3>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-[#F7F6F0] text-[#787D74] border border-[#EAE6DC]">
                  ID: #{customerId}
                </span>
              </div>
              <p className="text-xs text-[#787D74] flex items-center gap-2 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#526044]" />
                <span className="font-medium text-[#333831]">{data?.city || 'Loading location...'}</span>
                <span>•</span>
                <Calendar className="w-3.5 h-3.5 text-[#787D74]" />
                <span>Registered: {data?.registration_date || '—'}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close customer dossier"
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
            <p className="font-semibold">{error || 'Customer not found.'}</p>
          </div>
        ) : (
          <>
            {/* Segmentation Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-[#F7F6F0] rounded-xl border border-[#EAE6DC] flex flex-col justify-between">
                <span className="text-[11px] text-[#787D74] uppercase tracking-wider block font-medium">
                  Spend Tier
                </span>
                <span
                  className={`mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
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

              <div className="p-3 bg-[#F7F6F0] rounded-xl border border-[#EAE6DC] flex flex-col justify-between">
                <span className="text-[11px] text-[#787D74] uppercase tracking-wider block font-medium">
                  Catalog Segment
                </span>
                <span
                  className={`mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    SEGMENT_BADGES[data.customer_segment] ||
                    'bg-[#F7F6F0] text-[#787D74] border-[#E2DDD2]'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  {data.customer_segment}
                </span>
              </div>

              <div className="p-3 bg-[#F7F6F0] rounded-xl border border-[#EAE6DC] flex flex-col justify-between">
                <span className="text-[11px] text-[#787D74] uppercase tracking-wider block font-medium">
                  Demographic Profile
                </span>
                <span className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#E8EDE4] text-[#526044] border border-[#CAD8C5]">
                  <User className="w-3.5 h-3.5" />
                  {data.customer_profile}
                </span>
              </div>
            </div>

            {/* Order & Transaction Details */}
            <div className="p-4 bg-[#F7F6F0] rounded-xl border border-[#EAE6DC] space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-[#333831] flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#526044]" />
                  <span>Order Commercial Details</span>
                </h4>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    STATUS_BADGES[data.order_status] || 'bg-white text-[#787D74] border-[#E2DDD2]'
                  }`}
                >
                  {data.order_status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2.5 border-t border-[#EDE8DF] text-xs">
                <div>
                  <span className="text-[#787D74] block">Order ID</span>
                  <span className="font-mono text-[#333831] font-semibold">#{data.order_id}</span>
                </div>
                <div>
                  <span className="text-[#787D74] block">Order Date</span>
                  <span className="text-[#333831] font-medium">{data.order_date}</span>
                </div>
                <div>
                  <span className="text-[#787D74] block">Gross Spend</span>
                  <span className="font-semibold text-[#526044] text-sm">
                    {formatCurrency(data.order_amount)}
                  </span>
                </div>
                <div>
                  <span className="text-[#787D74] block">Basket Units</span>
                  <span className="font-semibold text-[#333831]">{data.quantity} units</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2.5 border-t border-[#EDE8DF] text-xs">
                <div>
                  <span className="text-[#787D74] block">Payment Method</span>
                  <span className="text-[#333831] flex items-center gap-1 font-medium">
                    <CreditCard className="w-3.5 h-3.5 text-[#787D74]" />
                    {data.payment_method}
                  </span>
                </div>
                <div>
                  <span className="text-[#787D74] block">Elapsed Recency</span>
                  <span className="text-[#333831] flex items-center gap-1 font-medium">
                    <Clock className="w-3.5 h-3.5 text-[#526044]" />
                    {data.days_since_order} days ago
                  </span>
                </div>
                <div>
                  <span className="text-[#787D74] block">Recency Cohort</span>
                  <span className="text-[#526044] font-semibold">{data.recency_cohort}</span>
                </div>
              </div>
            </div>

            {/* Product Purchased */}
            <div className="p-4 bg-[#F7F6F0] rounded-xl border border-[#EAE6DC] space-y-2">
              <h4 className="text-sm font-semibold text-[#333831] flex items-center gap-2">
                <Package className="w-4 h-4 text-[#526044]" />
                <span>Purchased Product SKU</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2.5 border-t border-[#EDE8DF] text-xs items-center">
                <div className="sm:col-span-6">
                  <span className="font-semibold text-[#333831] block">
                    {data.product.product_name}
                  </span>
                  <span className="text-[#787D74] text-[11px] mt-0.5 block">
                    SKU #{data.product.product_id} • {data.product.brand} • {data.product.sport_category}
                  </span>
                </div>
                <div className="sm:col-span-3">
                  <span className="text-[#787D74] block">Catalog Price</span>
                  <span className="font-semibold text-[#333831]">
                    {formatCurrency(data.product.catalog_price)}
                  </span>
                  {data.product.discount_pct > 0 && (
                    <span className="text-[10px] text-[#526044] font-medium block">
                      {data.product.discount_pct}% Discount
                    </span>
                  )}
                </div>
                <div className="sm:col-span-3">
                  <span className="text-[#787D74] block">Rating</span>
                  <span className="font-semibold text-[#B58A63] flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-[#B58A63]" />
                    {data.product.rating} / 5.0
                  </span>
                </div>
              </div>
            </div>

            {/* Shipping Details */}
            {data.shipping && (
              <div className="p-4 bg-[#F7F6F0] rounded-xl border border-[#EAE6DC] space-y-2">
                <h4 className="text-sm font-semibold text-[#333831] flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#526044]" />
                  <span>Logistics & Fulfillment</span>
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2.5 border-t border-[#EDE8DF] text-xs">
                  <div>
                    <span className="text-[#787D74] block">Method</span>
                    <span className="text-[#333831] font-medium">{data.shipping.shipping_method}</span>
                  </div>
                  <div>
                    <span className="text-[#787D74] block">Shipping Cost</span>
                    <span className="text-[#333831] font-medium">{formatCurrency(data.shipping.shipping_cost)}</span>
                  </div>
                  <div>
                    <span className="text-[#787D74] block">Delivery Delay</span>
                    <span
                      className={`font-semibold ${
                        data.shipping.delivery_delay_days > 0
                          ? 'text-[#C88E72]'
                          : 'text-[#526044]'
                      }`}
                    >
                      {data.shipping.delivery_delay_days > 0
                        ? `+${data.shipping.delivery_delay_days} days late`
                        : 'On-time delivery'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#787D74] block">Delay Prediction (ML)</span>
                    <span className="text-[#333831] font-mono text-[11px]">
                      {data.shipping.delay_prediction}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </>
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
