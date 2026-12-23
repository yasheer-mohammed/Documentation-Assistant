import { checkOllamaConnection } from "@/lib/ai/ollama";
import {
  checkDatabaseConnection,
  checkPgvector,
} from "@/lib/database/vector-db";
import { jsonOk } from "@/lib/utils/api-response";

export async function GET() {
  const [database, pgvector, ollama] = await Promise.all([
    checkDatabaseConnection(),
    checkPgvector(),
    checkOllamaConnection(),
  ]);

  const ok = database.ok && pgvector.ok && ollama.ok;

  return jsonOk(
    {
      status: ok ? "ok" : "degraded",
      application: { ok: true },
      database,
      pgvector,
      ollama,
    },
    ok ? 200 : 503,
  );
}
