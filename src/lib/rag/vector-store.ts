import { Document } from "@langchain/core/documents";
import { PGVectorStore, type MetadataFilter } from "@langchain/pgvector";
import { getEmbeddings } from "@/lib/ai/embeddings";
import { prisma } from "@/lib/database/prisma";
import { env } from "@/lib/utils/env";
import { logger } from "@/lib/utils/logger";

export const VECTOR_TABLE_NAME = "document_chunk_embeddings";

export type ChunkVectorInput = {
  id: string;
  content: string;
  embedding: number[];
  metadata: Record<string, unknown>;
};

export type RetrievedChunk = {
  id: string;
  content: string;
  score: number;
  documentId: string;
  originalName: string;
  pageNumber: number | null;
  chunkIndex: number | null;
  metadata: Record<string, unknown>;
};

const globalForVectorStore = globalThis as unknown as {
  vectorStore?: Promise<PGVectorStore>;
};

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

async function ensureVectorIndex(store: PGVectorStore) {
  await store.createHnswIndex({
    dimensions: env.embeddingDimensions(),
    m: 16,
    efConstruction: 64,
  });
}

async function createVectorStore(): Promise<PGVectorStore> {
  const store = await PGVectorStore.initialize(getEmbeddings(), {
    postgresConnectionOptions: {
      connectionString: env.databaseUrl(),
    },
    tableName: VECTOR_TABLE_NAME,
    columns: {
      idColumnName: "id",
      vectorColumnName: "vector",
      contentColumnName: "content",
      metadataColumnName: "metadata",
    },
    distanceStrategy: "cosine",
    scoreNormalization: "similarity",
    dimensions: env.embeddingDimensions(),
  });

  await ensureVectorIndex(store);
  logger.info("PGVectorStore initialized", {
    tableName: VECTOR_TABLE_NAME,
    dimensions: env.embeddingDimensions(),
  });
  return store;
}

export async function getVectorStore(): Promise<PGVectorStore> {
  if (!globalForVectorStore.vectorStore) {
    globalForVectorStore.vectorStore = createVectorStore().catch((error) => {
      globalForVectorStore.vectorStore = undefined;
      throw error;
    });
  }

  return globalForVectorStore.vectorStore;
}

export async function addChunkEmbeddings(chunks: ChunkVectorInput[]): Promise<void> {
  if (chunks.length === 0) {
    return;
  }

  const store = await getVectorStore();
  const documents = chunks.map(
    (chunk) =>
      new Document({
        pageContent: chunk.content,
        metadata: chunk.metadata,
      }),
  );

  await store.addVectors(
    chunks.map((chunk) => chunk.embedding),
    documents,
    { ids: chunks.map((chunk) => chunk.id) },
  );
}

export async function deleteChunkEmbeddingsByDocumentId(documentId: string): Promise<void> {
  const store = await getVectorStore();
  await store.delete({ filter: { documentId } });
}

export async function deleteChunkEmbeddingsByIds(ids: string[]): Promise<void> {
  if (ids.length === 0) {
    return;
  }

  const store = await getVectorStore();
  await store.delete({ ids });
}

export async function searchSimilarChunks(options: {
  queryEmbedding: number[];
  topK?: number;
  documentId?: string;
  similarityThreshold?: number;
}): Promise<RetrievedChunk[]> {
  const store = await getVectorStore();
  const topK = options.topK ?? env.ragTopK();
  const threshold = options.similarityThreshold ?? env.ragSimilarityThreshold();
  const filter: MetadataFilter | undefined = options.documentId
    ? { documentId: options.documentId }
    : undefined;

  const results = await store.similaritySearchVectorWithScore(
    options.queryEmbedding,
    topK,
    filter,
  );

  return results
    .map(([document, score]) => {
      const metadata = (document.metadata ?? {}) as Record<string, unknown>;
      return {
        id: document.id ? String(document.id) : asString(metadata.chunkId),
        content: document.pageContent,
        score,
        documentId: asString(metadata.documentId),
        originalName: asString(metadata.originalName),
        pageNumber: asNumber(metadata.pageNumber),
        chunkIndex: asNumber(metadata.chunkIndex),
        metadata,
      };
    })
    .filter((chunk) => chunk.score >= threshold);
}

export async function countStoredEmbeddings(): Promise<number> {
  const result = await prisma.$queryRawUnsafe<Array<{ count: bigint }>>(
    `SELECT COUNT(*)::bigint AS count FROM ${VECTOR_TABLE_NAME}`,
  );
  return Number(result[0]?.count ?? 0);
}

export async function closeVectorStore(): Promise<void> {
  if (!globalForVectorStore.vectorStore) {
    return;
  }

  const pending = globalForVectorStore.vectorStore;
  globalForVectorStore.vectorStore = undefined;

  try {
    const store = await pending;
    await store.end();
  } catch {
    // Initialization may have failed before a pool was created.
  }
}
