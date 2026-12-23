import { validateRetrievedContext } from "@/lib/rag/context-validator";
import type { RetrievedChunk } from "@/lib/rag/vector-store";

export function validateContextNode(state: { chunks: RetrievedChunk[] }) {
  return {
    contextSufficient: validateRetrievedContext(state.chunks),
  };
}

export function routeAfterValidation(state: { contextSufficient: boolean }) {
  return state.contextSufficient ? "generateAnswer" : "fallbackResponse";
}
