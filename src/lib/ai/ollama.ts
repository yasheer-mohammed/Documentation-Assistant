import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { ChatOllama } from "@langchain/ollama";
import { env } from "@/lib/utils/env";

export class OllamaError extends Error {
  readonly code:
    | "CONNECTION_FAILED"
    | "MODEL_UNAVAILABLE"
    | "GENERATION_FAILED";

  constructor(
    code: OllamaError["code"],
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "OllamaError";
    this.code = code;
  }
}

type OllamaTagsResponse = {
  models?: Array<{ name?: string; model?: string }>;
};

const globalForOllama = globalThis as unknown as {
  chatModel?: ChatOllama;
};

function normalizeModelName(name: string): string {
  return name.trim().toLowerCase();
}

function modelMatches(available: string, expected: string): boolean {
  const left = normalizeModelName(available);
  const right = normalizeModelName(expected);
  return left === right || left.startsWith(`${right}:`) || right.startsWith(`${left}:`);
}

async function fetchOllama(path: string, init?: RequestInit): Promise<Response> {
  const url = `${env.ollamaBaseUrl().replace(/\/$/, "")}${path}`;

  try {
    return await fetch(url, {
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(10_000),
    });
  } catch (error) {
    throw new OllamaError(
      "CONNECTION_FAILED",
      `Unable to reach Ollama at ${env.ollamaBaseUrl()}. Start the local Ollama service and try again.`,
      { cause: error },
    );
  }
}

export function getChatModel(): ChatOllama {
  if (!globalForOllama.chatModel) {
    globalForOllama.chatModel = new ChatOllama({
      model: env.ollamaModel(),
      baseUrl: env.ollamaBaseUrl(),
      temperature: 0.1,
      numPredict: 256,
      numCtx: 2048,
    });
  }

  return globalForOllama.chatModel;
}

export async function listOllamaModels(): Promise<string[]> {
  const response = await fetchOllama("/api/tags");

  if (!response.ok) {
    throw new OllamaError(
      "CONNECTION_FAILED",
      `Ollama returned HTTP ${response.status} while listing models.`,
    );
  }

  const payload = (await response.json()) as OllamaTagsResponse;
  return (payload.models ?? [])
    .map((model) => model.name ?? model.model ?? "")
    .filter(Boolean);
}

export async function checkOllamaConnection(): Promise<{
  ok: boolean;
  baseUrl: string;
  model: string;
  models: string[];
  error?: string;
}> {
  const baseUrl = env.ollamaBaseUrl();
  const model = env.ollamaModel();

  try {
    const models = await listOllamaModels();
    const available = models.some((name) => modelMatches(name, model));

    if (!available) {
      return {
        ok: false,
        baseUrl,
        model,
        models,
        error: `Model "${model}" is not available in Ollama. Run: ollama pull ${model}`,
      };
    }

    return { ok: true, baseUrl, model, models };
  } catch (error) {
    return {
      ok: false,
      baseUrl,
      model,
      models: [],
      error: error instanceof Error ? error.message : "Unknown Ollama error",
    };
  }
}

function messageContentToText(content: unknown): string {
  if (typeof content === "string") {
    return content.trim();
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          return String((part as { text?: unknown }).text ?? "");
        }
        return "";
      })
      .join("")
      .trim();
  }

  return String(content ?? "").trim();
}

async function assertOllamaReady() {
  const health = await checkOllamaConnection();
  if (!health.ok) {
    throw new OllamaError(
      health.models.length === 0 && health.error?.includes("Unable to reach")
        ? "CONNECTION_FAILED"
        : "MODEL_UNAVAILABLE",
      health.error ?? "Ollama is unavailable",
    );
  }
}

export async function generateOllamaResponse(prompt: string): Promise<string> {
  await assertOllamaReady();

  try {
    const result = await getChatModel().invoke(prompt);
    return messageContentToText(result.content);
  } catch (error) {
    throw new OllamaError(
      "GENERATION_FAILED",
      "Ollama failed to generate a response.",
      { cause: error },
    );
  }
}

export async function generateOllamaChat(
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
): Promise<string> {
  await assertOllamaReady();

  try {
    const result = await getChatModel().invoke(
      messages.map((message) => {
        if (message.role === "system") return new SystemMessage(message.content);
        if (message.role === "assistant") return new AIMessage(message.content);
        return new HumanMessage(message.content);
      }),
    );
    return messageContentToText(result.content);
  } catch (error) {
    throw new OllamaError(
      "GENERATION_FAILED",
      "Ollama failed to generate a response.",
      { cause: error },
    );
  }
}
