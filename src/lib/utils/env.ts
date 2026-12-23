import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optional(name: string, fallback: string): string {
  return process.env[name] ?? fallback;
}

function optionalNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Environment variable ${name} must be a number`);
  }
  return parsed;
}

export const env = {
  databaseUrl: () => required("DATABASE_URL"),
  ollamaBaseUrl: () => optional("OLLAMA_BASE_URL", "http://localhost:11434"),
  ollamaModel: () => optional("OLLAMA_MODEL", "llama3.2:3b"),
  embeddingModel: () => optional("EMBEDDING_MODEL", "Xenova/all-MiniLM-L6-v2"),
  embeddingDimensions: () => optionalNumber("EMBEDDING_DIMENSIONS", 384),
  embeddingCacheDir: () => optional("EMBEDDING_CACHE_DIR", "./.cache/transformers"),
  uploadDir: () => optional("UPLOAD_DIR", "./uploads"),
  maxFileSizeMb: () => optionalNumber("MAX_FILE_SIZE_MB", 20),
  ragChunkSize: () => optionalNumber("RAG_CHUNK_SIZE", 1000),
  ragChunkOverlap: () => optionalNumber("RAG_CHUNK_OVERLAP", 200),
  ragTopK: () => optionalNumber("RAG_TOP_K", 5),
  ragSimilarityThreshold: () => optionalNumber("RAG_SIMILARITY_THRESHOLD", 0.25),
};
