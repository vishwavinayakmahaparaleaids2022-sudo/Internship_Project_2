'use client';

import type { TopProductItem } from '@/types/api';
import { formatCurrency, formatNumber, truncate } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchTopProducts } from '@/lib/api/analytics';
import SectionHeader from '@/components/ui/SectionHeader';
import LoadingSkeleton from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function TopProductsTable() {
  const { data, loading, error, refetch } = useApiData<TopProductItem[]>(fetchTopProducts);

  if (loading)
    return (
      <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)]">
        <SectionHeader title="Top Performing SKUs" description="Ranked by cumulative gross revenue" />
        <div className="mt-4">
          <LoadingSkeleton rows={6} />
        </div>
      </div>
    );
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const top10 = data.slice(0, 10);

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#EDE8DF] gap-2">
        <SectionHeader 
          title="Top Performing SKUs" 
          description="Leading revenue generators from the 100-product core catalog" 
        />
        <span className="text-xs text-[#787D74] bg-[#F7F6F0] border border-[#EAE6DC] px-3 py-1 rounded-full self-start sm:self-auto font-medium">
          Top 10 of 100 SKUs
        </span>
      </div>

      <div className="overflow-x-auto mt-2">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E2DDD2] bg-[#FAF8F5]">
              <th className="text-left py-3 px-3 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider w-12">
                #
              </th>
              <th className="text-left py-3 px-3 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider">
                Product & Specification
              </th>
              <th className="text-left py-3 px-3 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider hidden md:table-cell">
                Sport Category
              </th>
              <th className="text-left py-3 px-3 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider hidden lg:table-cell">
                Brand
              </th>
              <th className="text-right py-3 px-3 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider">
                Gross Revenue
              </th>
              <th className="text-right py-3 px-3 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider hidden sm:table-cell">
                Orders
              </th>
              <th className="text-right py-3 px-3 text-[11px] font-semibold text-[#787D74] uppercase tracking-wider hidden sm:table-cell">
                Units
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE8DF]">
            {top10.map((product, idx) => (
              <tr
                key={product.product_id}
                className="hover:bg-[#F7F6F0]/80 transition-colors group"
              >
                <td className="py-3 px-3 text-xs font-semibold text-[#787D74]">
                  <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-semibold ${
                    idx < 3 ? 'bg-[#E8EDE4] text-[#526044] border border-[#CAD8C5]' : 'text-[#787D74]'
                  }`}>
                    {idx + 1}
                  </span>
                </td>
                <td className="py-3 px-3">
                  <div className="flex flex-col">
                    <span className="text-[#333831] font-semibold text-sm group-hover:text-[#526044] transition-colors">
                      {product.product_name}
                    </span>
                    <span className="text-xs text-[#787D74] font-mono mt-0.5">
                      SKU #{product.product_id}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-3 text-xs text-[#526044] font-medium hidden md:table-cell">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8EDE4] border border-[#CAD8C5]">
                    {product.sport_category}
                  </span>
                </td>
                <td className="py-3 px-3 text-xs text-[#787D74] hidden lg:table-cell">
                  {product.brand}
                </td>
                <td className="py-3 px-3 text-right text-sm font-semibold text-[#333831] tabular-nums">
                  {formatCurrency(product.gross_revenue)}
                </td>
                <td className="py-3 px-3 text-right text-xs text-[#787D74] hidden sm:table-cell tabular-nums font-medium">
                  {formatNumber(product.orders_count)}
                </td>
                <td className="py-3 px-3 text-right text-xs text-[#787D74] hidden sm:table-cell tabular-nums font-medium">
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
