'use client';

import type { CategorySalesItem } from '@/types/api';
import { formatCurrency, formatPercent } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchCategorySales } from '@/lib/api/analytics';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function OverviewCategoryList() {
  const { data, loading, error, refetch } = useApiData<CategorySalesItem[]>(fetchCategorySales);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const sorted = [...data].sort((a, b) => b.gross_sales - a.gross_sales);
  const maxSales = sorted[0]?.gross_sales || 1;

  return (
    <div>
      <h2 className="text-[15px] font-semibold text-[#333831] tracking-tight mb-1">
        Category Contribution
      </h2>
      <p className="text-xs text-[#787D74] mb-5">
        Revenue by sport discipline
      </p>

      <div className="space-y-3">
        {sorted.map((cat, idx) => {
          const pct = (cat.gross_sales / maxSales) * 100;
          return (
            <div key={cat.category} className="group">
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-sm text-[#333831] font-medium group-hover:text-[#526044] transition-colors">
                  {cat.category}
                </span>
                <span className="text-xs text-[#787D74] tabular-nums">
                  {formatPercent(cat.percentage_contribution)}
                </span>
              </div>
              <div className="h-2 bg-[#F2EFE9] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: idx === 0 ? '#526044' : idx < 3 ? '#7E8F6A' : '#B5C1A8',
                  }}
                />
              </div>
              <p className="text-[11px] text-[#9A9E95] mt-0.5 tabular-nums">
                {formatCurrency(cat.gross_sales)}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
