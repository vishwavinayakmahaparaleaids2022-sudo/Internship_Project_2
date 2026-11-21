import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';

export default function SalesPage() {
  return (
    <>
      <PageHeader
        title="Sales Analytics"
        description="Detailed sales analysis, trends, and payment method breakdowns."
      />
      <EmptyState message="Sales analytics module under development — coming in Phase 4.2." />
    </>
  );
}
