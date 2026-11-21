import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';

export default function ReturnsPage() {
  return (
    <>
      <PageHeader
        title="Returns Analysis"
        description="Return rates, category breakdown, and product-level return data."
      />
      <EmptyState message="Returns module under development — coming in Phase 4.2." />
    </>
  );
}
