import { listConversations } from "@/lib/services/chat-service";
import { jsonError, jsonOk } from "@/lib/utils/api-response";

export async function GET() {
  try {
    const conversations = await listConversations();
    return jsonOk(
      conversations.map((conversation) => ({
        id: conversation.id,
        title: conversation.title,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        messageCount: conversation._count.messages,
        lastMessage: conversation.messages[0]
          ? {
              role: conversation.messages[0].role,
              content: conversation.messages[0].content,
              createdAt: conversation.messages[0].createdAt,
            }
          : null,
      })),
    );
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to load chat history.",
      500,
    );
  }
}
