import { jsonError, jsonOk } from "@/lib/utils/api-response";
import { listDocuments, toPublicDocument } from "@/lib/services/document-service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() || undefined;
    const documents = await listDocuments(query);
    return jsonOk(documents.map((document) => toPublicDocument(document)));
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to list documents.",
      500,
    );
  }
}
