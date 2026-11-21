import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';

export default function CustomersPage() {
  return (
    <>
      <PageHeader
        title="Customer Analytics"
        description="Customer segments, profiles, and city-level distribution."
      />
      <EmptyState message="Customers module under development — coming in Phase 4.2." />
    </>
  );
}
