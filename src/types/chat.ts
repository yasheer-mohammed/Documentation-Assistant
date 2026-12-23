export const INSUFFICIENT_CONTEXT_MESSAGE =
  "I couldn't find sufficient information in the uploaded documentation to answer this question.";

export type ChatRole = "USER" | "ASSISTANT" | "SYSTEM";

export type ChatTurn = {
  role: ChatRole;
  content: string;
};

export type SourceReference = {
  chunkId: string;
  documentId: string;
  originalName: string;
  pageNumber: number | null;
  chunkIndex: number | null;
  score: number;
  snippet: string;
};

export type ChatAnswer = {
  conversationId: string;
  answer: string;
  sources: SourceReference[];
  usedFallback: boolean;
};
