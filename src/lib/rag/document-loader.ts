import { readFile } from "node:fs/promises";
import { Document } from "@langchain/core/documents";
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { PDFParse } from "pdf-parse";
import type { AllowedFileType } from "@/lib/utils/file-validation";
import type { ExtractedDocument } from "@/types/documents";

function normalizeText(value: string): string {
  return value.replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim();
}

async function loadTextDocument(
  filePath: string,
  fileType: AllowedFileType,
  originalName: string,
): Promise<ExtractedDocument> {
  const loader = new TextLoader(filePath);
  const documents = await loader.load();
  const content = normalizeText(documents.map((doc) => doc.pageContent).join("\n"));

  if (!content) {
    throw new Error("No text could be extracted from the uploaded file.");
  }

  return {
    pages: [
      {
        pageNumber: null,
        content,
        metadata: {
          source: originalName,
          fileType,
          loader: "TextLoader",
        },
      },
    ],
    metadata: {
      source: originalName,
      fileType,
      pageCount: 1,
      loader: "TextLoader",
    },
  };
}

async function loadPdfDocument(
  filePath: string,
  originalName: string,
): Promise<ExtractedDocument> {
  const buffer = await readFile(filePath);
  const parser = new PDFParse({ data: new Uint8Array(buffer) });

  try {
    const [textResult, info] = await Promise.all([
      parser.getText(),
      parser.getInfo().catch(() => null),
    ]);

    const pages = textResult.pages
      .map((page) => ({
        pageNumber: page.num,
        content: normalizeText(page.text),
        metadata: {
          source: originalName,
          fileType: "pdf",
          pageNumber: page.num,
          loader: "PDFParse",
        },
      }))
      .filter((page) => page.content.length > 0);

    if (pages.length === 0) {
      throw new Error("No text could be extracted from the PDF.");
    }

    return {
      pages,
      metadata: {
        source: originalName,
        fileType: "pdf",
        pageCount: textResult.total,
        title: info?.info?.Title ?? null,
        author: info?.info?.Author ?? null,
        loader: "PDFParse",
      },
    };
  } finally {
    await parser.destroy();
  }
}

export async function extractDocument(options: {
  filePath: string;
  fileType: AllowedFileType;
  originalName: string;
}): Promise<ExtractedDocument> {
  if (options.fileType === "pdf") {
    return loadPdfDocument(options.filePath, options.originalName);
  }

  return loadTextDocument(options.filePath, options.fileType, options.originalName);
}

export function toLangChainDocuments(extracted: ExtractedDocument): Document[] {
  return extracted.pages.map(
    (page) =>
      new Document({
        pageContent: page.content,
        metadata: page.metadata,
      }),
  );
}
