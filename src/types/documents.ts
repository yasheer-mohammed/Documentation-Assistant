import type { Document } from "@langchain/core/documents";

export type ExtractedPage = {
  pageNumber: number | null;
  content: string;
  metadata: Record<string, unknown>;
};

export type ExtractedDocument = {
  pages: ExtractedPage[];
  metadata: Record<string, unknown>;
};

export type ChunkRecord = {
  chunkIndex: number;
  content: string;
  pageNumber: number | null;
  metadata: Record<string, unknown>;
};

export type LoadedDocuments = Document[];
