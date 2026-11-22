'use client';

import { RotateCcw, Package, IndianRupee } from 'lucide-react';
import type { ReturnsAnalytics } from '@/types/api';
import { formatCurrency, formatPercent, formatNumber } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchReturnsAnalytics } from '@/lib/api/analytics';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function ReturnsSummary() {
  const { data, loading, error, refetch } = useApiData<ReturnsAnalytics>(fetchReturnsAnalytics);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 shadow-[0_1px_3px_rgba(51,56,49,0.04)] flex flex-col justify-between">
      <div>
        <SectionHeader title="Returns & Adjustments" description="Customer returns and revenue restitution" />
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="p-3.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="p-1.5 rounded-md bg-white border border-[#E2DDD2] text-[#C88E72]">
                <RotateCcw className="w-3.5 h-3.5" />
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#787D74]">Returned</span>
            </div>
            <p className="text-base font-semibold text-[#333831]">{formatNumber(data.returned_orders_count)}</p>
            <p className="text-[10px] text-[#787D74] mt-0.5">Orders reversed</p>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="p-1.5 rounded-md bg-white border border-[#E2DDD2] text-[#B58A63]">
                <Package className="w-3.5 h-3.5" />
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#787D74]">Rate</span>
            </div>
            <p className="text-base font-semibold text-[#333831]">{formatPercent(data.return_percentage)}</p>
            <p className="text-[10px] text-[#787D74] mt-0.5">Of gross volume</p>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="p-1.5 rounded-md bg-white border border-[#E2DDD2] text-[#526044]">
                <IndianRupee className="w-3.5 h-3.5" />
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#787D74]">Value</span>
            </div>
            <p className="text-base font-semibold text-[#333831]">{formatCurrency(data.gross_sales_returned)}</p>
            <p className="text-[10px] text-[#787D74] mt-0.5">Total refunded</p>
          </div>
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-[#EDE8DF]">
        <p className="text-[11px] text-[#787D74] leading-relaxed italic">{data.data_notice}</p>
      </div>
    </div>
  );
}
