import type { ChatTurn } from "@/types/chat";

export class QueryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QueryValidationError";
  }
}

export function receiveQuestion(question: unknown): string {
  if (typeof question !== "string") {
    throw new QueryValidationError("A question is required.");
  }

  const normalized = question.replace(/\s+/g, " ").trim();
  if (!normalized) {
    throw new QueryValidationError("A question is required.");
  }

  if (normalized.length > 4000) {
    throw new QueryValidationError("Question is too long.");
  }

  return normalized;
}

export function processQuery(question: string, history: ChatTurn[] = []): string {
  const recentUserQuestions = history
    .filter((turn) => turn.role === "USER")
    .slice(-2)
    .map((turn) => turn.content.trim())
    .filter(Boolean);

  if (recentUserQuestions.length === 0) {
    return question;
  }

  return [...recentUserQuestions, question].join("\n");
}
