import { toSourceReferences } from "@/lib/rag/context-validator";
import type { RetrievedChunk } from "@/lib/rag/vector-store";

export function attachSourcesNode(state: {
  chunks: RetrievedChunk[];
  usedFallback: boolean;
}) {
  if (state.usedFallback) {
    return { sources: [] };
  }

  return {
    sources: toSourceReferences(state.chunks),
  };
}
