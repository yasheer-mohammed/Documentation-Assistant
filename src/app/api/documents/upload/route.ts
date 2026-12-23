import { jsonError, jsonOk } from "@/lib/utils/api-response";
import {
  DuplicateDocumentError,
  ingestUploadedFile,
  toPublicDocument,
} from "@/lib/services/document-service";
import { FileValidationError } from "@/lib/utils/file-validation";
import { logger } from "@/lib/utils/logger";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonError("Upload a file using the form field named \"file\".");
    }

    const document = await ingestUploadedFile(file);
    return jsonOk(document ? toPublicDocument(document) : document, 201);
  } catch (error) {
    if (error instanceof FileValidationError) {
      return jsonError(error.message, error.status);
    }

    if (error instanceof DuplicateDocumentError) {
      return jsonError(error.message, 409, { documentId: error.documentId });
    }

    logger.error("Upload request failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });

    return jsonError(
      error instanceof Error ? error.message : "Document upload failed.",
      500,
    );
  }
}
