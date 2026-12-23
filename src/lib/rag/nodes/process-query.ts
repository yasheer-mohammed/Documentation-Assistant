import { processQuery } from "@/lib/rag/query-processor";
import type { ChatTurn } from "@/types/chat";

export function processQueryNode(state: {
  question: string;
  history: ChatTurn[];
}) {
  return {
    processedQuery: processQuery(state.question, state.history),
  };
}
