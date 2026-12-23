import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export default function DocumentsPage() {
  return (
    <div>
      <PageHeader
        title="Documentation Library"
        description="Browse, search, and manage uploaded technical documents."
      />
      <EmptyState
        title="No documents uploaded yet"
        description="Upload PDF, TXT, or Markdown files to start building the local knowledge base."
      />
    </div>
  );
}
