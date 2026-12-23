import { randomUUID } from "node:crypto";
import { embedDocumentChunks } from "@/lib/ai/embeddings";
import { prisma } from "@/lib/database/prisma";
import { extractDocument } from "@/lib/rag/document-loader";
import { splitExtractedDocument } from "@/lib/rag/text-splitter";
import {
  addChunkEmbeddings,
  deleteChunkEmbeddingsByDocumentId,
} from "@/lib/rag/vector-store";
import { logger } from "@/lib/utils/logger";
import {
  validateUpload,
  type AllowedFileType,
} from "@/lib/utils/file-validation";
import {
  hashBuffer,
  removeStoredFile,
  storeUploadedFile,
} from "@/lib/utils/storage";

export class DuplicateDocumentError extends Error {
  readonly documentId: string;

  constructor(documentId: string) {
    super("This document has already been uploaded.");
    this.name = "DuplicateDocumentError";
    this.documentId = documentId;
  }
}

export async function listDocuments(query?: string) {
  return prisma.document.findMany({
    where: query
      ? {
          OR: [
            { originalName: { contains: query, mode: "insensitive" } },
            { filename: { contains: query, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
  });
}

export async function getDocumentById(id: string) {
  return prisma.document.findUnique({
    where: { id },
    include: {
      chunks: {
        orderBy: { chunkIndex: "asc" },
        select: {
          id: true,
          chunkIndex: true,
          pageNumber: true,
          content: true,
          metadata: true,
          createdAt: true,
        },
      },
    },
  });
}

export function toPublicDocument<T extends { storagePath?: string }>(document: T) {
  const publicDocument = { ...document };
  delete publicDocument.storagePath;
  return publicDocument;
}

export async function ingestUploadedFile(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const { originalName, fileType } = validateUpload({
    name: file.name,
    size: buffer.byteLength,
    type: file.type || undefined,
  });
  const fileHash = hashBuffer(buffer);

  const existing = await prisma.document.findUnique({
    where: { fileHash },
  });

  if (existing) {
    throw new DuplicateDocumentError(existing.id);
  }

  const stored = await storeUploadedFile(originalName, buffer);

  const document = await prisma.document.create({
    data: {
      filename: stored.filename,
      originalName,
      fileType,
      fileSize: buffer.byteLength,
      fileHash,
      storagePath: stored.storagePath,
      status: "PENDING",
    },
  });

  try {
    await prisma.document.update({
      where: { id: document.id },
      data: { status: "PROCESSING", errorMessage: null },
    });

    const extracted = await extractDocument({
      filePath: stored.storagePath,
      fileType,
      originalName,
    });
    const chunks = await splitExtractedDocument(extracted, fileType);
    const embeddings = await embedDocumentChunks(chunks.map((chunk) => chunk.content));

    if (embeddings.length !== chunks.length) {
      throw new Error("Embedding generation did not return one vector per chunk.");
    }

    const storedChunks = chunks.map((chunk, index) => {
      const chunkId = randomUUID();
      const metadata = {
        ...chunk.metadata,
        ...extracted.metadata,
        chunkId,
        documentId: document.id,
        originalName,
        fileType,
        pageNumber: chunk.pageNumber,
        chunkIndex: chunk.chunkIndex,
      };

      return {
        id: chunkId,
        documentId: document.id,
        chunkIndex: chunk.chunkIndex,
        content: chunk.content,
        pageNumber: chunk.pageNumber,
        metadata,
        embedding: embeddings[index],
      };
    });

    await prisma.documentChunk.createMany({
      data: storedChunks.map((chunk) => ({
        id: chunk.id,
        documentId: chunk.documentId,
        chunkIndex: chunk.chunkIndex,
        content: chunk.content,
        pageNumber: chunk.pageNumber,
        metadata: chunk.metadata,
      })),
    });

    await addChunkEmbeddings(
      storedChunks.map((chunk) => ({
        id: chunk.id,
        content: chunk.content,
        embedding: chunk.embedding,
        metadata: chunk.metadata,
      })),
    );

    await prisma.document.update({
      where: { id: document.id },
      data: {
        status: "COMPLETED",
        totalChunks: chunks.length,
        errorMessage: null,
      },
    });

    logger.info("Document processed", {
      documentId: document.id,
      originalName,
      chunks: chunks.length,
      embeddingDimensions: embeddings[0]?.length ?? 0,
      storedVectors: storedChunks.length,
    });

    return getDocumentById(document.id);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Document processing failed.";

    logger.error("Document processing failed", {
      documentId: document.id,
      originalName,
      error: message,
    });

    await deleteChunkEmbeddingsByDocumentId(document.id).catch((cleanupError) => {
      logger.error("Failed to roll back document vectors", {
        documentId: document.id,
        error: cleanupError instanceof Error ? cleanupError.message : "Unknown error",
      });
    });

    await prisma.document.update({
      where: { id: document.id },
      data: {
        status: "FAILED",
        errorMessage: message,
      },
    });

    throw error;
  }
}

export async function deleteDocument(id: string) {
  const document = await prisma.document.findUnique({
    where: { id },
  });

  if (!document) {
    throw new Error("Document not found.");
  }

  await deleteChunkEmbeddingsByDocumentId(id);
  await prisma.document.delete({
    where: { id },
  });
  await removeStoredFile(document.storagePath);

  logger.info("Document deleted", {
    documentId: id,
    originalName: document.originalName,
  });

  return { id };
}

export type { AllowedFileType };
