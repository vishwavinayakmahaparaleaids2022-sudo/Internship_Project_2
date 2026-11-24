'use client';

import { Layers } from 'lucide-react';
import type { ReturnsAnalytics } from '@/types/api';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchReturnsAnalytics } from '@/lib/api/analytics';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function ReturnsCategoryBreakdown() {
  const { data, loading, error, refetch } = useApiData<ReturnsAnalytics>(fetchReturnsAnalytics);

  if (loading) {
    return <ChartSkeleton />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  if (!data || !data.category_breakdown || data.category_breakdown.length === 0) {
    return (
      <div className="bg-white border border-[#EDE8DF] rounded-xl p-6 text-center text-sm text-[#787D74]">
        No category return data available.
      </div>
    );
  }

  const maxReturnRate = Math.max(...data.category_breakdown.map((c) => c.return_rate), 1);

  return (
    <div className="bg-white border border-[#EDE8DF] rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EDE8DF] pb-4">
        <div>
          <h3 className="text-base font-bold text-[#333831]">Category Return Exposure</h3>
          <p className="text-xs text-[#787D74] mt-0.5">
            Return incident counts, category-specific return rates, and refunded gross value.
          </p>
        </div>
        <span className="text-xs font-medium text-[#526044] bg-[#E8EDE4] px-2.5 py-1 rounded-full border border-[#CAD8C5] self-start sm:self-auto">
          {data.category_breakdown.length} Categories
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#EDE8DF] text-[11px] font-semibold text-[#787D74] uppercase tracking-wider">
              <th className="pb-3 pr-4">Sport Category</th>
              <th className="pb-3 px-4 text-right">Returns</th>
              <th className="pb-3 px-4 text-right">Category Rate</th>
              <th className="pb-3 pl-4 text-right">Returned Sales</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE8DF]/60">
            {data.category_breakdown.map((item) => (
              <tr key={item.category} className="hover:bg-[#FAF9F5] transition-colors">
                <td className="py-3 pr-4 font-medium text-[#333831] flex items-center gap-2">
                  <div className="p-1 rounded bg-[#F7F6F0] border border-[#EDE8DF] text-[#526044]">
                    <Layers className="w-3 h-3" />
                  </div>
                  <span>{item.category}</span>
                </td>
                <td className="py-3 px-4 text-right tabular-nums text-[#333831] font-semibold">
                  {formatNumber(item.returned_orders)}
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <div className="w-14 bg-[#EDE8DF] h-1.5 rounded-full overflow-hidden hidden sm:block">
                      <div
                        className="bg-[#C88E72] h-full rounded-full"
                        style={{ width: `${(item.return_rate / maxReturnRate) * 100}%` }}
                      />
                    </div>
                    <span className="tabular-nums font-medium text-[#333831]">
                      {formatPercent(item.return_rate, 2)}
                    </span>
                  </div>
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
