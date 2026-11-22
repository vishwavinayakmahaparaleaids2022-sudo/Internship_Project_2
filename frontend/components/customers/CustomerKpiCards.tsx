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
        context="100% single-order accounts"
        icon={Users}
        iconColor="text-[#526044]"
      />

      {/* 2. Cumulative Spend */}
      <KPICard
        label="Cumulative Spend"
        value={formatCurrencyCompact(data.total_spend)}
        context={formatCurrency(data.total_spend)}
        icon={IndianRupee}
        iconColor="text-[#526044]"
      />

      {/* 3. Average Spend (AOV) */}
      <KPICard
        label="Average Spend"
        value={formatCurrency(data.average_spend)}
        context="Mean basket yield per customer"
        icon={ShoppingBag}
        iconColor="text-[#7E8F6A]"
      />

      {/* 4. Peak Customer Spend */}
      <KPICard
        label="Peak Customer Spend"
        value={formatCurrency(data.max_spend)}
        context="Maximum observed single basket"
        icon={Award}
        iconColor="text-[#B58A63]"
      />

      {/* 5. Units per Customer */}
      <KPICard
        label="Basket Quantity"
        value={`${data.average_basket_quantity} units`}
        context="Average physical items per order"
        icon={ShoppingBag}
        iconColor="text-[#7E8F6A]"
      />

      {/* 6. Primary Metros */}
      <KPICard
        label="Top Metro Center"
        value={data.top_city}
        context={`${data.top_city_customer_count} accounts (${formatCurrencyCompact(data.top_city_revenue)})`}
        icon={MapPin}
        iconColor="text-[#526044]"
      />
    </div>
  );
}
