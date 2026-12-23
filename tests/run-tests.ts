import { readFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { extractDocument } from "../src/lib/rag/document-loader";
import { splitExtractedDocument } from "../src/lib/rag/text-splitter";
import {
  embedQuestion,
  verifyEmbeddingModel,
} from "../src/lib/ai/embeddings";
import { checkOllamaConnection } from "../src/lib/ai/ollama";
import { prisma } from "../src/lib/database/prisma";
import { checkDatabaseConnection, checkPgvector } from "../src/lib/database/vector-db";
import { processQuery, receiveQuestion } from "../src/lib/rag/query-processor";
import { validateRetrievedContext } from "../src/lib/rag/context-validator";
import { runRagWorkflow } from "../src/lib/rag/rag-graph";
import {
  closeVectorStore,
  countStoredEmbeddings,
  searchSimilarChunks,
} from "../src/lib/rag/vector-store";
import {
  deleteConversation,
  getConversation,
  listConversations,
} from "../src/lib/services/chat-service";
import {
  deleteDocument,
  ingestUploadedFile,
  listDocuments,
} from "../src/lib/services/document-service";
import { INSUFFICIENT_CONTEXT_MESSAGE } from "../src/types/chat";

type TestResult = { name: string; ok: boolean; detail?: string };

const results: TestResult[] = [];

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function run(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name}`);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    results.push({ name, ok: false, detail });
    console.error(`FAIL  ${name}: ${detail}`);
  }
}

async function fixtureFile(filename: string, unique: string) {
  const filePath = path.resolve(process.cwd(), "tests/fixtures", filename);
  const buffer = await readFile(filePath);
  const type = filename.endsWith(".pdf")
    ? "application/pdf"
    : filename.endsWith(".md")
      ? "text/markdown"
      : "text/plain";
  return new File([buffer, Buffer.from(`\n${unique}\n`)], `${unique}-${filename}`, {
    type,
  });
}

async function main() {
  const suffix = randomUUID().slice(0, 8);
  let txtId = "";
  let mdId = "";
  let pdfId = "";
  let conversationId = "";

  await run("PostgreSQL connection", async () => {
    const result = await checkDatabaseConnection();
    assert(result.ok, result.error ?? "database unavailable");
  });

  await run("pgvector availability", async () => {
    const result = await checkPgvector();
    assert(result.ok, result.error ?? "pgvector unavailable");
  });

  await run("TXT extraction", async () => {
    const extracted = await extractDocument({
      filePath: path.resolve("tests/fixtures/sample.txt"),
      fileType: "txt",
      originalName: "sample.txt",
    });
    assert(extracted.pages[0]?.content.includes("pgvector"), "TXT text missing");
  });

  await run("Markdown extraction", async () => {
    const extracted = await extractDocument({
      filePath: path.resolve("tests/fixtures/sample.md"),
      fileType: "md",
      originalName: "sample.md",
    });
    assert(extracted.pages[0]?.content.includes("LangGraph"), "Markdown text missing");
  });

  await run("PDF extraction and page numbers", async () => {
    const extracted = await extractDocument({
      filePath: path.resolve("tests/fixtures/sample.pdf"),
      fileType: "pdf",
      originalName: "sample.pdf",
    });
    assert(extracted.pages.length >= 2, "PDF pages missing");
    assert(extracted.pages[0]?.pageNumber === 1, "PDF page number missing");
  });

  await run("Chunk generation and metadata", async () => {
    const extracted = await extractDocument({
      filePath: path.resolve("tests/fixtures/postgres-docs.md"),
      fileType: "md",
      originalName: "postgres-docs.md",
    });
    const chunks = await splitExtractedDocument(extracted, "md");
    assert(chunks.length > 0, "No chunks generated");
    assert(chunks[0]?.metadata.source === "postgres-docs.md", "Chunk metadata missing");
  });

  await run("Local embedding generation", async () => {
    const verified = await verifyEmbeddingModel();
    assert(verified.dimensions === 384, "Unexpected embedding dimensions");
    const query = await embedQuestion("How does pgvector search work?");
    assert(query.length === 384, "Query embedding dimensions mismatch");
  });

  await run("Query processing", async () => {
    const question = receiveQuestion("  How does   pgvector work? ");
    assert(question === "How does pgvector work?", "Question was not normalized");
    const processed = processQuery("What about page numbers?", [
      { role: "USER", content: "How does retrieval work?" },
    ]);
    assert(processed.includes("How does retrieval work?"), "Follow-up context missing");
  });

  await run("Context validation", async () => {
    assert(
      validateRetrievedContext([]) === false,
      "Empty retrieval should be insufficient",
    );
    assert(
      validateRetrievedContext([
        {
          id: "chunk",
          content: "pgvector stores embeddings",
          score: 0.8,
          documentId: "doc",
          originalName: "guide.md",
          pageNumber: 1,
          chunkIndex: 0,
          metadata: {},
        },
      ]) === true,
      "Relevant chunk should pass validation",
    );
  });

  await run("Document ingest, listing, duplicate detection", async () => {
    const txt = await ingestUploadedFile(await fixtureFile("sample.txt", suffix));
    const md = await ingestUploadedFile(await fixtureFile("postgres-docs.md", suffix));
    const pdf = await ingestUploadedFile(await fixtureFile("sample.pdf", suffix));
    assert(txt?.status === "COMPLETED", "TXT ingest failed");
    assert(md?.status === "COMPLETED", "Markdown ingest failed");
    assert(pdf?.status === "COMPLETED", "PDF ingest failed");
    txtId = txt!.id;
    mdId = md!.id;
    pdfId = pdf!.id;

    const listed = await listDocuments(suffix);
    assert(listed.length === 3, "Document listing did not return ingested files");

    let duplicate = false;
    try {
      await ingestUploadedFile(await fixtureFile("sample.txt", suffix));
    } catch (error) {
      duplicate = error instanceof Error && error.name === "DuplicateDocumentError";
    }
    assert(duplicate, "Duplicate upload was not rejected");
  });

  await run("Vector insertion, Top-K, filtering, search", async () => {
    const stored = await countStoredEmbeddings();
    assert(stored > 0, "No embeddings stored");
    const queryEmbedding = await embedQuestion("Where does pgvector store embeddings?");
    const top = await searchSimilarChunks({
      queryEmbedding,
      topK: 1,
      similarityThreshold: 0,
    });
    assert(top.length === 1, "Top-K retrieval failed");
    const filtered = await searchSimilarChunks({
      queryEmbedding,
      topK: 5,
      documentId: mdId,
      similarityThreshold: 0,
    });
    assert(filtered.length > 0, "Filtered retrieval returned nothing");
    assert(
      filtered.every((chunk) => chunk.documentId === mdId),
      "Metadata filter leaked other documents",
    );
  });

  await run("Empty retrieval fallback", async () => {
    const result = await runRagWorkflow({
      question: "What is the capital of Atlantis?",
      documentId: "00000000-0000-4000-8000-000000000000",
    });
    assert(result.usedFallback, "Expected fallback for missing document filter");
    assert(
      result.answer === INSUFFICIENT_CONTEXT_MESSAGE,
      "Fallback message did not match the required text",
    );
    assert(result.sources.length === 0, "Fallback invented sources");
  });

  await run("Ollama connection", async () => {
    const health = await checkOllamaConnection();
    assert(health.ok, health.error ?? "Ollama unavailable");
  });

  await run("RAG answer generation and source references", async () => {
    const result = await runRagWorkflow({
      question: "Where are document embeddings stored?",
      documentId: mdId,
    });
    assert(!result.usedFallback, "Expected a grounded answer");
    assert(result.answer.length > 0, "Empty generated answer");
    assert(result.sources.length > 0, "Missing source references");
    assert(
      result.sources.every((source) => source.documentId === mdId),
      "Sources did not come from retrieved chunks",
    );
  });

  await run("Chat history persistence", async () => {
    const { askQuestion } = await import("../src/lib/services/chat-service");
    const answer = await askQuestion({
      question: "Which local model generates answers?",
      documentId: mdId,
    });
    conversationId = answer.conversationId;
    const history = await listConversations();
    assert(
      history.some((conversation) => conversation.id === conversationId),
      "Conversation was not stored",
    );
    const conversation = await getConversation(conversationId);
    assert((conversation?.messages.length ?? 0) >= 2, "Messages were not stored");
  });

  await run("Document and conversation deletion", async () => {
    await deleteDocument(txtId);
    await deleteDocument(mdId);
    await deleteDocument(pdfId);
    if (conversationId) {
      await deleteConversation(conversationId);
    }
    const remaining = await prisma.document.count({
      where: { originalName: { contains: suffix } },
    });
    assert(remaining === 0, "Deleted documents are still present");
  });

  const failed = results.filter((result) => !result.ok);
  console.log(
    JSON.stringify(
      {
        passed: results.length - failed.length,
        failed: failed.length,
        results,
      },
      null,
      2,
    ),
  );

  if (failed.length > 0) {
    process.exitCode = 1;
  }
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
