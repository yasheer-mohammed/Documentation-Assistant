import { embedQuestion } from "@/lib/ai/embeddings";
import {
  searchSimilarChunks,
  type RetrievedChunk,
} from "@/lib/rag/vector-store";
import { env } from "@/lib/utils/env";

export async function retrieveRelevantChunks(options: {
  question: string;
  topK?: number;
  documentId?: string;
  similarityThreshold?: number;
}): Promise<RetrievedChunk[]> {
  const queryEmbedding = await embedQuestion(options.question);

  return searchSimilarChunks({
    queryEmbedding,
    topK: options.topK ?? env.ragTopK(),
    documentId: options.documentId,
    similarityThreshold: options.similarityThreshold ?? env.ragSimilarityThreshold(),
  });
}
