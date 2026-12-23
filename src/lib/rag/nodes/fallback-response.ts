import { INSUFFICIENT_CONTEXT_MESSAGE } from "@/types/chat";

export function fallbackResponseNode() {
  return {
    answer: INSUFFICIENT_CONTEXT_MESSAGE,
    sources: [],
    usedFallback: true,
  };
}
