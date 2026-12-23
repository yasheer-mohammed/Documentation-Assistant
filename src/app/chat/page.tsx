import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export default function ChatPage() {
  return (
    <div>
      <PageHeader
        title="AI Chat Assistant"
        description="Ask technical questions grounded in your uploaded documentation."
      />
      <EmptyState
        title="Chat will use retrieved documentation"
        description="Answers will include source references from actual document chunks."
      />
    </div>
  );
}
