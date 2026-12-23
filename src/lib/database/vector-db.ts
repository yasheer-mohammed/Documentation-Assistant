import { prisma } from "@/lib/database/prisma";

export async function checkDatabaseConnection(): Promise<{
  ok: boolean;
  database?: string;
  error?: string;
}> {
  try {
    const result = await prisma.$queryRaw<Array<{ current_database: string }>>`
      SELECT current_database()
    `;

    return {
      ok: true,
      database: result[0]?.current_database,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown database error",
    };
  }
}

export async function checkPgvector(): Promise<{
  ok: boolean;
  version?: string;
  error?: string;
}> {
  try {
    const available = await prisma.$queryRaw<
      Array<{ name: string; installed_version: string | null }>
    >`
      SELECT name, installed_version
      FROM pg_available_extensions
      WHERE name = 'vector'
    `;

    if (!available[0]) {
      return {
        ok: false,
        error: "pgvector is not installed on this PostgreSQL server",
      };
    }

    if (!available[0].installed_version) {
      await prisma.$executeRawUnsafe("CREATE EXTENSION IF NOT EXISTS vector");
    }

    const installed = await prisma.$queryRaw<Array<{ extversion: string }>>`
      SELECT extversion
      FROM pg_extension
      WHERE extname = 'vector'
    `;

    if (!installed[0]?.extversion) {
      return {
        ok: false,
        error: "pgvector extension could not be enabled",
      };
    }

    return {
      ok: true,
      version: installed[0].extversion,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown pgvector error",
    };
  }
}
