import { receiveQuestion } from "@/lib/rag/query-processor";

export function receiveQuestionNode(state: { question: string }) {
  return {
    question: receiveQuestion(state.question),
  };
}
