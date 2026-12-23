import { retrieveRelevantChunks } from "@/lib/rag/retriever";

export async function retrieveDocumentsNode(state: {
  processedQuery: string;
  documentId?: string | null;
}) {
  const chunks = await retrieveRelevantChunks({
    question: state.processedQuery,
    documentId: state.documentId || undefined,
  });

  return { chunks };
}
