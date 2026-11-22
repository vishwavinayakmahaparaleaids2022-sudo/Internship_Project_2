'use client';

import type { TopProductItem } from '@/types/api';
import { formatCurrency, formatNumber } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchTopProducts } from '@/lib/api/analytics';
import LoadingSkeleton from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function TopProductsTable() {
  const { data, loading, error, refetch } = useApiData<TopProductItem[]>(fetchTopProducts);

  if (loading)
    return (
      <div>
        <div className="h-5 w-36 bg-[#EAE6DC] rounded mb-4 animate-pulse" />
        <LoadingSkeleton rows={6} />
      </div>
    );
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const top10 = data.slice(0, 10);

  return (
    <div>
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="text-[15px] font-semibold text-[#333831] tracking-tight">
          Top Products
        </h2>
        <span className="text-xs text-[#787D74]">
          Top 10 of {formatNumber(data.length)} SKUs
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E2DDD2]">
              <th className="text-left py-2.5 pr-3 text-[11px] font-medium text-[#9A9E95] uppercase tracking-wider w-8">
                #
              </th>
              <th className="text-left py-2.5 px-3 text-[11px] font-medium text-[#9A9E95] uppercase tracking-wider">
                Product
              </th>
              <th className="text-left py-2.5 px-3 text-[11px] font-medium text-[#9A9E95] uppercase tracking-wider hidden md:table-cell">
                Category
              </th>
              <th className="text-right py-2.5 px-3 text-[11px] font-medium text-[#9A9E95] uppercase tracking-wider">
                Revenue
              </th>
              <th className="text-right py-2.5 pl-3 text-[11px] font-medium text-[#9A9E95] uppercase tracking-wider hidden sm:table-cell">
                Units
              </th>
            </tr>
          </thead>
          <tbody>
            {top10.map((product, idx) => (
              <tr
                key={product.product_id}
                className="border-b border-[#F2EFE9] last:border-0 hover:bg-[#FAFAF6] transition-colors"
              >
                <td className="py-3 pr-3 text-xs tabular-nums text-[#9A9E95] font-medium">
                  {idx + 1}
                </td>
                <td className="py-3 px-3">
                  <div className="text-sm text-[#333831] font-medium leading-tight">
                    {product.product_name}
                  </div>
                  <div className="text-[11px] text-[#9A9E95] mt-0.5">
                    {product.brand}
                  </div>
                </td>
                <td className="py-3 px-3 text-xs text-[#787D74] hidden md:table-cell">
                  {product.sport_category}
                </td>
                <td className="py-3 px-3 text-right text-sm font-semibold text-[#333831] tabular-nums">
                  {formatCurrency(product.gross_revenue)}
                </td>
                <td className="py-3 pl-3 text-right text-xs text-[#787D74] tabular-nums hidden sm:table-cell">
                  {formatNumber(product.quantity_sold)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
