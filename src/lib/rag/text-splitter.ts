import {
  MarkdownTextSplitter,
  RecursiveCharacterTextSplitter,
} from "@langchain/textsplitters";
import { env } from "@/lib/utils/env";
import type { AllowedFileType } from "@/lib/utils/file-validation";
import type { ChunkRecord, ExtractedDocument } from "@/types/documents";

function createSplitter(fileType: AllowedFileType) {
  const chunkSize = env.ragChunkSize();
  const chunkOverlap = env.ragChunkOverlap();

  if (fileType === "md") {
    return new MarkdownTextSplitter({ chunkSize, chunkOverlap });
  }

  return new RecursiveCharacterTextSplitter({ chunkSize, chunkOverlap });
}

export async function splitExtractedDocument(
  extracted: ExtractedDocument,
  fileType: AllowedFileType,
): Promise<ChunkRecord[]> {
  const splitter = createSplitter(fileType);
  const chunks: ChunkRecord[] = [];

  for (const page of extracted.pages) {
    const documents = await splitter.createDocuments(
      [page.content],
      [
        {
          ...page.metadata,
          pageNumber: page.pageNumber,
        },
      ],
    );

    for (const document of documents) {
      const content = document.pageContent.trim();
      if (!content) continue;

      chunks.push({
        chunkIndex: chunks.length,
        content,
        pageNumber: page.pageNumber,
        metadata: {
          ...document.metadata,
          pageNumber: page.pageNumber,
        },
      });
    }
  }

  if (chunks.length === 0) {
    throw new Error("Document splitting produced no chunks.");
  }

  return chunks;
}
