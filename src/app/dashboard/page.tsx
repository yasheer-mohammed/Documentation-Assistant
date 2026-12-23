import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export default function DashboardPage() {
  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of uploaded documentation, processing status, and recent conversations."
      />
      <EmptyState
        title="Dashboard metrics will appear here"
        description="Upload documentation and start a conversation to populate this workspace."
      />
    </div>
  );
}
