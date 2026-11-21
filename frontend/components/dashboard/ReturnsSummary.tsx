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
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5">
      <SectionHeader title="Returns Summary" />
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-900/40">
          <div className="p-2 rounded-lg bg-red-500/10 text-red-400">
            <RotateCcw className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Returned</p>
            <p className="text-sm font-semibold text-slate-200">
              {formatNumber(data.returned_orders_count)} orders
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-900/40">
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Return Rate</p>
            <p className="text-sm font-semibold text-slate-200">
              {formatPercent(data.return_percentage)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-900/40">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Value Returned</p>
            <p className="text-sm font-semibold text-slate-200">
              {formatCurrency(data.gross_sales_returned)}
            </p>
          </div>
        </div>
      </div>
      <p className="text-xs text-slate-500 italic">{data.data_notice}</p>
    </div>
  );
}
