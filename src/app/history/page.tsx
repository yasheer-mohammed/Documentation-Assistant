import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export default function HistoryPage() {
  return (
    <div>
      <PageHeader
        title="Chat History"
        description="Review, continue, or delete previous conversations."
      />
      <EmptyState
        title="No conversations yet"
        description="Questions and answers will be stored in PostgreSQL."
      />
    </div>
  );
}
