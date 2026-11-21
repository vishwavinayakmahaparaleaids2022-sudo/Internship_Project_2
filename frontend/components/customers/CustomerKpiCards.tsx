'use client';

import { useState, useEffect } from 'react';
import { Users, IndianRupee, ShoppingBag, Award, MapPin } from 'lucide-react';
import { formatCurrency, formatCurrencyCompact, formatNumber } from '@/lib/utils/formatting';
import { fetchCustomerOverview } from '@/lib/api/customers';
import type { CustomerOverviewResponse } from '@/types/api';
import KPICard from '@/components/dashboard/KPICard';
import { KPICardSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

export default function CustomerKpiCards() {
  const [data, setData] = useState<CustomerOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadKpis = async () => {
    setLoading(true);
    setError(null);
    try {
      const overview = await fetchCustomerOverview();
      setData(overview);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load customer overview KPIs';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadKpis();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <KPICardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorState
        message={error || 'An unexpected error occurred while fetching customer intelligence.'}
        onRetry={loadKpis}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {/* 1. Total Customers */}
      <KPICard
        label="Total Customers"
        value={formatNumber(data.total_customers)}
        context="100% single-order baseline (750 orders)"
        icon={Users}
        iconColor="text-blue-400"
      />

      {/* 2. Cumulative Spend */}
      <KPICard
        label="Cumulative Spend"
        value={formatCurrencyCompact(data.total_spend)}
        context={formatCurrency(data.total_spend)}
        icon={IndianRupee}
        iconColor="text-emerald-400"
      />

      {/* 3. Average Spend (AOV) */}
      <KPICard
        label="Average Order Value"
        value={formatCurrency(data.average_spend)}
        context="Mean revenue per transaction"
        icon={ShoppingBag}
        iconColor="text-sky-400"
      />

      {/* 4. Peak Customer Spend */}
      <KPICard
        label="Peak Customer Spend"
        value={formatCurrency(data.max_spend)}
        context="Maximum observed single basket"
        icon={Award}
        iconColor="text-amber-400"
      />

      {/* 5. Units per Customer */}
      <KPICard
        label="Basket Quantity"
        value={`${data.average_basket_quantity} units`}
        context="Average items per customer basket"
        icon={ShoppingBag}
        iconColor="text-purple-400"
      />

      {/* 6. Top Metropolitan City */}
      <KPICard
        label="Top Market: Bengaluru"
        value={`${data.top_city_customer_count} Accounts`}
        context={`${formatCurrencyCompact(data.top_city_revenue)} revenue (11.7%)`}
        icon={MapPin}
        iconColor="text-cyan-400"
      />
    </div>
  );
}
