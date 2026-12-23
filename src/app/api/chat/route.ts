import { OllamaError } from "@/lib/ai/ollama";
import { askQuestion } from "@/lib/services/chat-service";
import { QueryValidationError } from "@/lib/rag/query-processor";
import { jsonError, jsonOk } from "@/lib/utils/api-response";
import { logger } from "@/lib/utils/logger";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      question?: unknown;
      conversationId?: unknown;
      documentId?: unknown;
    };

    const conversationId =
      typeof body.conversationId === "string" && body.conversationId
        ? body.conversationId
        : undefined;
    const documentId =
      typeof body.documentId === "string" && body.documentId
        ? body.documentId
        : undefined;

    const result = await askQuestion({
      question: body.question,
      conversationId,
      documentId,
    });

    return jsonOk(result);
  } catch (error) {
    if (error instanceof QueryValidationError) {
      return jsonError(error.message, 400);
    }

    if (error instanceof Error && error.message === "Conversation not found.") {
      return jsonError(error.message, 404);
    }

    if (error instanceof OllamaError) {
      const status = error.code === "GENERATION_FAILED" ? 502 : 503;
      return jsonError(error.message, status, { code: error.code });
    }

    logger.error("Chat request failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });

    return jsonError(
      error instanceof Error ? error.message : "Unable to answer the question.",
      500,
    );
  }
}
