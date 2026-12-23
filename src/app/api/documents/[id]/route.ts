import { jsonError, jsonOk } from "@/lib/utils/api-response";
import {
  deleteDocument,
  getDocumentById,
  toPublicDocument,
} from "@/lib/services/document-service";
import { logger } from "@/lib/utils/logger";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/documents/[id]">,
) {
  try {
    const { id } = await context.params;
    const document = await getDocumentById(id);

    if (!document) {
      return jsonError("Document not found.", 404);
    }

    return jsonOk(toPublicDocument(document));
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to load document.",
      500,
    );
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/documents/[id]">,
) {
  try {
    const { id } = await context.params;
    const existing = await getDocumentById(id);

    if (!existing) {
      return jsonError("Document not found.", 404);
    }

    const result = await deleteDocument(id);
    return jsonOk(result);
  } catch (error) {
    logger.error("Document deletion failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return jsonError(
      error instanceof Error ? error.message : "Unable to delete document.",
      500,
    );
  }
}
