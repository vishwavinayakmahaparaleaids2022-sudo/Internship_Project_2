'use client';

import { Package } from 'lucide-react';
import type { ReturnsAnalytics } from '@/types/api';
import { formatCurrency, formatNumber } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchReturnsAnalytics } from '@/lib/api/analytics';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function ReturnsProductTable() {
  const { data, loading, error, refetch } = useApiData<ReturnsAnalytics>(fetchReturnsAnalytics);

  if (loading) {
    return <ChartSkeleton />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  if (!data || !data.product_breakdown || data.product_breakdown.length === 0) {
    return (
      <div className="bg-white border border-[#EDE8DF] rounded-xl p-6 text-center text-sm text-[#787D74]">
        No returned product records available.
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#EDE8DF] rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EDE8DF] pb-4">
        <div>
          <h3 className="text-base font-bold text-[#333831]">Top Returned SKUs</h3>
          <p className="text-xs text-[#787D74] mt-0.5">
            Specific catalog products with observed return cases in the sales ledger.
          </p>
        </div>
        <span className="text-xs font-medium text-[#787D74] bg-[#F7F6F0] px-2.5 py-1 rounded-md border border-[#EDE8DF] self-start sm:self-auto">
          Top {data.product_breakdown.length} Products
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#EDE8DF] text-[11px] font-semibold text-[#787D74] uppercase tracking-wider">
              <th className="pb-3 pr-4">Product Name</th>
              <th className="pb-3 px-4">Category</th>
              <th className="pb-3 px-4 text-right">SKU ID</th>
              <th className="pb-3 px-4 text-right">Returned Orders</th>
              <th className="pb-3 pl-4 text-right">Returned Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE8DF]/60">
            {data.product_breakdown.map((item) => (
              <tr key={`${item.product_id}-${item.product_name}`} className="hover:bg-[#FAF9F5] transition-colors">
                <td className="py-3 pr-4 font-medium text-[#333831] flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-[#F7F6F0] border border-[#EDE8DF] text-[#7E8F6A]">
                    <Package className="w-3.5 h-3.5" />
                  </div>
                  <span>{item.product_name}</span>
                </td>
                <td className="py-3 px-4 text-xs text-[#787D74]">
                  <span className="px-2 py-0.5 rounded bg-[#FAF9F5] border border-[#EDE8DF]">
                    {item.sport_category}
                  </span>
                </td>
                <td className="py-3 px-4 text-right tabular-nums text-xs text-[#9A9E95]">
                  #{item.product_id}
                </td>
                <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#333831]">
                  {formatNumber(item.returned_orders)}
                </td>
                <td className="py-3 pl-4 text-right tabular-nums font-medium text-[#333831]">
                  {formatCurrency(item.returned_sales)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
