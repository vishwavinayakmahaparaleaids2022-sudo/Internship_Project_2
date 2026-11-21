import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';

export default function IntelligencePage() {
  return (
    <>
      <PageHeader
        title="Intelligence & ML"
        description="Unified prediction service, demand intelligence, and ML governance."
      />
      <EmptyState message="Intelligence module under development — coming in Phase 4.2." />
    </>
  );
}
