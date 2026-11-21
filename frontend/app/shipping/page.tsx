import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';

export default function ShippingPage() {
  return (
    <>
      <PageHeader
        title="Shipping & Logistics"
        description="Delivery performance, delay analysis, and carrier metrics."
      />
      <EmptyState message="Shipping module under development — coming in Phase 4.2." />
    </>
  );
}
