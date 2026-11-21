import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';

export default function ProductsPage() {
  return (
    <>
      <PageHeader
        title="Product Catalog"
        description="Product performance, demand tiers, and ABC classification."
      />
      <EmptyState message="Products module under development — coming in Phase 4.2." />
    </>
  );
}
