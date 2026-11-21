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
      <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
        <SectionHeader title="Top Products by Revenue" />
        <LoadingSkeleton rows={6} />
      </div>
    );
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const top10 = data.slice(0, 10);

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
      <SectionHeader title="Top Products by Revenue" />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-700/50">
              <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Product
              </th>
              <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden md:table-cell">
                Category
              </th>
              <th className="text-left py-2.5 px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden lg:table-cell">
                Brand
              </th>
              <th className="text-right py-2.5 px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Revenue
              </th>
              <th className="text-right py-2.5 px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden sm:table-cell">
                Orders
              </th>
              <th className="text-right py-2.5 px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider hidden sm:table-cell">
                Qty
              </th>
            </tr>
          </thead>
          <tbody>
            {top10.map((product, idx) => (
              <tr
                key={product.product_id}
                className="border-b border-slate-800/40 hover:bg-slate-700/20 transition-colors"
              >
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 w-5">{idx + 1}</span>
                    <span className="text-slate-200 font-medium">
                      {truncate(product.product_name, 30)}
                    </span>
                  </div>
                </td>
                <td className="py-2.5 px-3 text-slate-400 hidden md:table-cell">
                  {product.sport_category}
                </td>
                <td className="py-2.5 px-3 text-slate-400 hidden lg:table-cell">
                  {product.brand}
                </td>
                <td className="py-2.5 px-3 text-right text-slate-200 font-medium">
                  {formatCurrency(product.gross_revenue)}
                </td>
                <td className="py-2.5 px-3 text-right text-slate-400 hidden sm:table-cell">
                  {formatNumber(product.orders_count)}
                </td>
                <td className="py-2.5 px-3 text-right text-slate-400 hidden sm:table-cell">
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
