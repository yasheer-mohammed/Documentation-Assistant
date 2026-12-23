import { readFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { prisma } from "../src/lib/database/prisma";
import { checkPgvector } from "../src/lib/database/vector-db";
import { embedQuestion } from "../src/lib/ai/embeddings";
import { retrieveRelevantChunks } from "../src/lib/rag/retriever";
import {
  VECTOR_TABLE_NAME,
  closeVectorStore,
  countStoredEmbeddings,
  deleteChunkEmbeddingsByDocumentId,
  getVectorStore,
  searchSimilarChunks,
} from "../src/lib/rag/vector-store";
import {
  deleteDocument,
  ingestUploadedFile,
} from "../src/lib/services/document-service";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function fileFromFixture(filename: string, uniqueSuffix: string) {
  const filePath = path.resolve(process.cwd(), "tests/fixtures", filename);
  const buffer = await readFile(filePath);
  const unique = Buffer.from(`\nPhase 7 verification ${uniqueSuffix}\n`);
  return new File([buffer, unique], `${uniqueSuffix}-${filename}`, {
    type: filename.endsWith(".md") ? "text/markdown" : "text/plain",
  });
}

async function countVectorsForDocument(documentId: string) {
  const rows = await prisma.$queryRawUnsafe<Array<{ count: bigint }>>(
    `SELECT COUNT(*)::bigint AS count
     FROM ${VECTOR_TABLE_NAME}
     WHERE metadata->>'documentId' = $1`,
    documentId,
  );
  return Number(rows[0]?.count ?? 0);
}

async function main() {
  const pgvector = await checkPgvector();
  assert(pgvector.ok, pgvector.error ?? "pgvector check failed");

  await getVectorStore();

  const suffix = randomUUID().slice(0, 8);
  const txt = await ingestUploadedFile(await fileFromFixture("sample.txt", suffix));
  const md = await ingestUploadedFile(await fileFromFixture("sample.md", suffix));

  assert(txt?.id && md?.id, "Ingest did not return both documents");
  assert(txt.status === "COMPLETED", `TXT ingest status is ${txt.status}`);
  assert(md.status === "COMPLETED", `Markdown ingest status is ${md.status}`);

  const txtVectors = await countVectorsForDocument(txt.id);
  const mdVectors = await countVectorsForDocument(md.id);
  assert(txtVectors === txt.totalChunks, "TXT vector count does not match chunk count");
  assert(mdVectors === md.totalChunks, "Markdown vector count does not match chunk count");

  const queryEmbedding = await embedQuestion(
    "How does pgvector store embeddings in PostgreSQL?",
  );
  const unfiltered = await searchSimilarChunks({
    queryEmbedding,
    topK: 5,
    similarityThreshold: 0,
  });
  assert(unfiltered.length > 0, "Similarity search returned no chunks");
  assert(
    unfiltered[0].score >= unfiltered[unfiltered.length - 1].score,
    "Results are not ordered by similarity",
  );
  assert(
    unfiltered.some((chunk) => /pgvector|PostgreSQL/i.test(chunk.content)),
    "Top results did not include the PostgreSQL/pgvector document",
  );

  const topOne = await searchSimilarChunks({
    queryEmbedding,
    topK: 1,
    similarityThreshold: 0,
  });
  assert(topOne.length === 1, "Top-K=1 did not return exactly one chunk");

  const filtered = await searchSimilarChunks({
    queryEmbedding,
    topK: 5,
    documentId: md.id,
    similarityThreshold: 0,
  });
  assert(filtered.length > 0, "Filtered search returned no Markdown chunks");
  assert(
    filtered.every((chunk) => chunk.documentId === md.id),
    "Metadata filter returned chunks from another document",
  );

  const retrieved = await retrieveRelevantChunks({
    question: "What nodes does the LangGraph RAG workflow use?",
    documentId: md.id,
    topK: 3,
    similarityThreshold: 0.2,
  });
  assert(retrieved.length > 0, "Retriever returned no chunks above the threshold");
  assert(
    retrieved.every((chunk) => chunk.score >= 0.2),
    "Retriever returned a chunk below the similarity threshold",
  );

  const beforeDelete = await countStoredEmbeddings();
  await deleteChunkEmbeddingsByDocumentId(txt.id);
  const afterVectorDelete = await countVectorsForDocument(txt.id);
  assert(afterVectorDelete === 0, "Document-specific vector deletion left rows behind");

  await deleteDocument(md.id);
  const afterDocumentDelete = await countVectorsForDocument(md.id);
  assert(afterDocumentDelete === 0, "Document deletion left Markdown vectors behind");

  await deleteDocument(txt.id);

  const remaining = await prisma.document.count({
    where: { originalName: { contains: suffix } },
  });
  assert(remaining === 0, "Verification documents were not cleaned up");

  console.log(
    JSON.stringify(
      {
        ok: true,
        pgvector: pgvector.version,
        txtChunks: txt.totalChunks,
        mdChunks: md.totalChunks,
        txtVectors,
        mdVectors,
        topScore: unfiltered[0]?.score,
        topSource: unfiltered[0]?.originalName,
        filteredCount: filtered.length,
        retrievedCount: retrieved.length,
        embeddingsBeforeDelete: beforeDelete,
        embeddingsAfterCleanup: await countStoredEmbeddings(),
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeVectorStore();
    await prisma.$disconnect();
  });
