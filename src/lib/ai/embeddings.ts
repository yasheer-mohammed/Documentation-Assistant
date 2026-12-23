import path from "node:path";
import { Embeddings } from "@langchain/core/embeddings";
import { env as transformersEnv, pipeline } from "@huggingface/transformers";
import type { FeatureExtractionPipeline } from "@huggingface/transformers";
import { env } from "@/lib/utils/env";
import { logger } from "@/lib/utils/logger";

export class EmbeddingError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "EmbeddingError";
  }
}

const globalForEmbeddings = globalThis as unknown as {
  embeddingPipeline?: Promise<FeatureExtractionPipeline>;
  localEmbeddings?: LocalHuggingFaceEmbeddings;
};

function configureTransformersCache() {
  transformersEnv.allowLocalModels = true;
  transformersEnv.allowRemoteModels = true;
  transformersEnv.useFSCache = true;
  transformersEnv.cacheDir = path.resolve(process.cwd(), env.embeddingCacheDir());
}

function assertDimensions(vector: number[], expected: number, label: string) {
  if (vector.length !== expected) {
    throw new EmbeddingError(
      `${label} embedding has ${vector.length} dimensions, expected ${expected}.`,
    );
  }
}

async function loadPipeline(): Promise<FeatureExtractionPipeline> {
  if (!globalForEmbeddings.embeddingPipeline) {
    configureTransformersCache();
    const model = env.embeddingModel();

    logger.info("Loading local embedding model", {
      model,
      cacheDir: transformersEnv.cacheDir,
    });

    globalForEmbeddings.embeddingPipeline = pipeline(
      "feature-extraction",
      model,
    ) as Promise<FeatureExtractionPipeline>;
  }

  try {
    return await globalForEmbeddings.embeddingPipeline;
  } catch (error) {
    globalForEmbeddings.embeddingPipeline = undefined;
    throw new EmbeddingError(
      `Failed to load local embedding model "${env.embeddingModel()}".`,
      { cause: error },
    );
  }
}

function tensorToVectors(output: { tolist: () => unknown }): number[][] {
  const values = output.tolist();

  if (!Array.isArray(values) || values.length === 0) {
    throw new EmbeddingError("Embedding model returned an empty tensor.");
  }

  if (typeof values[0] === "number") {
    return [values as number[]];
  }

  return values as number[][];
}

export class LocalHuggingFaceEmbeddings extends Embeddings {
  private readonly batchSize = 8;

  constructor() {
    super({});
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) {
      return [];
    }

    const extractor = await loadPipeline();
    const expected = env.embeddingDimensions();
    const embeddings: number[][] = [];

    for (let index = 0; index < texts.length; index += this.batchSize) {
      const batch = texts
        .slice(index, index + this.batchSize)
        .map((text) => text.replace(/\n/g, " ").trim() || " ");

      try {
        const output = await extractor(batch, {
          pooling: "mean",
          normalize: true,
        });
        const vectors = tensorToVectors(output);

        if (vectors.length !== batch.length) {
          throw new EmbeddingError(
            `Expected ${batch.length} embeddings, received ${vectors.length}.`,
          );
        }

        for (const vector of vectors) {
          assertDimensions(vector, expected, "Document");
          embeddings.push(vector);
        }
      } catch (error) {
        if (error instanceof EmbeddingError) {
          throw error;
        }
        throw new EmbeddingError("Failed to generate document embeddings.", {
          cause: error,
        });
      }
    }

    return embeddings;
  }

  async embedQuery(text: string): Promise<number[]> {
    const [vector] = await this.embedDocuments([text]);
    if (!vector) {
      throw new EmbeddingError("Failed to generate a query embedding.");
    }
    assertDimensions(vector, env.embeddingDimensions(), "Query");
    return vector;
  }
}

export function getEmbeddings(): LocalHuggingFaceEmbeddings {
  if (!globalForEmbeddings.localEmbeddings) {
    globalForEmbeddings.localEmbeddings = new LocalHuggingFaceEmbeddings();
  }
  return globalForEmbeddings.localEmbeddings;
}

export async function embedDocumentChunks(texts: string[]): Promise<number[][]> {
  return getEmbeddings().embedDocuments(texts);
}

export async function embedQuestion(question: string): Promise<number[]> {
  return getEmbeddings().embedQuery(question);
}

export async function verifyEmbeddingModel(): Promise<{
  model: string;
  dimensions: number;
  documentDimensions: number;
  queryDimensions: number;
}> {
  const documents = await embedDocumentChunks([
    "PostgreSQL stores document metadata.",
    "pgvector performs similarity search.",
  ]);
  const query = await embedQuestion("How does vector search work?");
  const dimensions = env.embeddingDimensions();

  for (const vector of documents) {
    assertDimensions(vector, dimensions, "Document");
  }
  assertDimensions(query, dimensions, "Query");

  return {
    model: env.embeddingModel(),
    dimensions,
    documentDimensions: documents[0]?.length ?? 0,
    queryDimensions: query.length,
  };
}

export function cosineSimilarity(left: number[], right: number[]): number {
  if (left.length !== right.length) {
    throw new EmbeddingError("Cannot compare embeddings with different dimensions.");
  }

  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;

  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftNorm += left[index] * left[index];
    rightNorm += right[index] * right[index];
  }

  if (leftNorm === 0 || rightNorm === 0) {
    return 0;
  }

  return dot / (Math.sqrt(leftNorm) * Math.sqrt(rightNorm));
}
