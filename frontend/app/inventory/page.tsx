import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';

export default function InventoryPage() {
  return (
    <>
      <PageHeader
        title="Inventory Management"
        description="Stock levels, replenishment priorities, and SCM risk engine."
      />
      <EmptyState message="Inventory module under development — coming in Phase 4.2." />
    </>
  );
}
