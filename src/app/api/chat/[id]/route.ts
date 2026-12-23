import {
  deleteConversation,
  getConversation,
  serializeConversation,
} from "@/lib/services/chat-service";
import { jsonError, jsonOk } from "@/lib/utils/api-response";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/chat/[id]">,
) {
  try {
    const { id } = await context.params;
    const conversation = await getConversation(id);

    if (!conversation) {
      return jsonError("Conversation not found.", 404);
    }

    return jsonOk(serializeConversation(conversation));
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to load conversation.",
      500,
    );
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/chat/[id]">,
) {
  try {
    const { id } = await context.params;
    const result = await deleteConversation(id);
    return jsonOk(result);
  } catch (error) {
    if (error instanceof Error && error.message === "Conversation not found.") {
      return jsonError(error.message, 404);
    }

    return jsonError(
      error instanceof Error ? error.message : "Unable to delete conversation.",
      500,
    );
  }
}
