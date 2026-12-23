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
