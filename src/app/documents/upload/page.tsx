import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export default function DocumentUploadPage() {
  return (
    <div>
      <PageHeader
        title="Document Upload"
        description="Upload technical documentation for local extraction, chunking, and embedding."
      />
      <EmptyState
        title="Upload pipeline is being wired"
        description="Supported formats: PDF, TXT, and Markdown. Files stay on this machine."
      />
    </div>
  );
}
