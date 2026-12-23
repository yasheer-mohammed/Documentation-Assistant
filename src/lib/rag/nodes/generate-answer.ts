import { generateOllamaChat } from "@/lib/ai/ollama";
import { formatContextForPrompt } from "@/lib/rag/context-validator";
import { buildRagMessages } from "@/lib/rag/prompt";
import type { RetrievedChunk } from "@/lib/rag/vector-store";
import type { ChatTurn } from "@/types/chat";
import { INSUFFICIENT_CONTEXT_MESSAGE } from "@/types/chat";

export async function generateAnswerNode(state: {
  question: string;
  history: ChatTurn[];
  chunks: RetrievedChunk[];
}) {
  const answer = await generateOllamaChat(
    buildRagMessages({
      question: state.question,
      history: state.history,
      context: formatContextForPrompt(state.chunks),
    }),
  );

  if (!answer) {
    return {
      answer: INSUFFICIENT_CONTEXT_MESSAGE,
      usedFallback: true,
    };
  }

  const usedFallback = answer.includes(INSUFFICIENT_CONTEXT_MESSAGE);
  return {
    answer,
    usedFallback,
  };
}
