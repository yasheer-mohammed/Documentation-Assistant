import type { RetrievedChunk } from "@/lib/rag/vector-store";
import { env } from "@/lib/utils/env";
import type { SourceReference } from "@/types/chat";

export function validateRetrievedContext(
  chunks: RetrievedChunk[],
  similarityThreshold = env.ragSimilarityThreshold(),
): boolean {
  if (chunks.length === 0) {
    return false;
  }

  return chunks.some(
    (chunk) =>
      chunk.content.trim().length > 0 &&
      chunk.documentId &&
      chunk.originalName &&
      chunk.score >= similarityThreshold,
  );
}

export function toSourceReferences(chunks: RetrievedChunk[]): SourceReference[] {
  return chunks.map((chunk) => ({
    chunkId: chunk.id,
    documentId: chunk.documentId,
    originalName: chunk.originalName,
    pageNumber: chunk.pageNumber,
    chunkIndex: chunk.chunkIndex,
    score: Number(chunk.score.toFixed(4)),
    snippet: chunk.content.slice(0, 400),
  }));
}

export function formatContextForPrompt(chunks: RetrievedChunk[]): string {
  return chunks
    .map((chunk, index) => {
      const page =
        chunk.pageNumber == null ? "n/a" : String(chunk.pageNumber);
      return [
        `[Source ${index + 1}]`,
        `document: ${chunk.originalName}`,
        `page: ${page}`,
        `chunk: ${chunk.chunkIndex ?? "n/a"}`,
        "content:",
        chunk.content,
      ].join("\n");
    })
    .join("\n\n");
}
