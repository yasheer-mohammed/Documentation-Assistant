import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { attachSourcesNode } from "@/lib/rag/nodes/attach-sources";
import { fallbackResponseNode } from "@/lib/rag/nodes/fallback-response";
import { generateAnswerNode } from "@/lib/rag/nodes/generate-answer";
import { processQueryNode } from "@/lib/rag/nodes/process-query";
import { receiveQuestionNode } from "@/lib/rag/nodes/receive-question";
import { retrieveDocumentsNode } from "@/lib/rag/nodes/retrieve-documents";
import {
  routeAfterValidation,
  validateContextNode,
} from "@/lib/rag/nodes/validate-context";
import type { RetrievedChunk } from "@/lib/rag/vector-store";
import type { ChatTurn, SourceReference } from "@/types/chat";
import { logger } from "@/lib/utils/logger";

const RagState = Annotation.Root({
  question: Annotation<string>,
  processedQuery: Annotation<string>,
  documentId: Annotation<string | null>,
  history: Annotation<ChatTurn[]>,
  chunks: Annotation<RetrievedChunk[]>,
  contextSufficient: Annotation<boolean>,
  answer: Annotation<string>,
  sources: Annotation<SourceReference[]>,
  usedFallback: Annotation<boolean>,
});

function createRagGraph() {
  return new StateGraph(RagState)
    .addNode("receiveQuestion", receiveQuestionNode)
    .addNode("processQuery", processQueryNode)
    .addNode("retrieveDocuments", retrieveDocumentsNode)
    .addNode("validateContext", validateContextNode)
    .addNode("generateAnswer", generateAnswerNode)
    .addNode("fallbackResponse", fallbackResponseNode)
    .addNode("attachSources", attachSourcesNode)
    .addEdge(START, "receiveQuestion")
    .addEdge("receiveQuestion", "processQuery")
    .addEdge("processQuery", "retrieveDocuments")
    .addEdge("retrieveDocuments", "validateContext")
    .addConditionalEdges("validateContext", routeAfterValidation, [
      "generateAnswer",
      "fallbackResponse",
    ])
    .addEdge("generateAnswer", "attachSources")
    .addEdge("attachSources", END)
    .addEdge("fallbackResponse", END)
    .compile();
}

const globalForGraph = globalThis as unknown as {
  ragGraph?: ReturnType<typeof createRagGraph>;
};

export function getRagGraph() {
  if (!globalForGraph.ragGraph) {
    globalForGraph.ragGraph = createRagGraph();
  }
  return globalForGraph.ragGraph;
}

export async function runRagWorkflow(input: {
  question: string;
  documentId?: string | null;
  history?: ChatTurn[];
}) {
  const graph = getRagGraph();
  const result = await graph.invoke({
    question: input.question,
    processedQuery: "",
    documentId: input.documentId ?? null,
    history: input.history ?? [],
    chunks: [],
    contextSufficient: false,
    answer: "",
    sources: [],
    usedFallback: false,
  });

  logger.info("LangGraph RAG workflow completed", {
    usedFallback: result.usedFallback,
    sourceCount: result.sources.length,
    chunkCount: result.chunks.length,
  });

  return {
    question: result.question,
    processedQuery: result.processedQuery,
    chunks: result.chunks,
    contextSufficient: result.contextSufficient,
    answer: result.answer,
    sources: result.sources,
    usedFallback: result.usedFallback,
  };
}
