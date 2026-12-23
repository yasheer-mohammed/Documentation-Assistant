import { getDashboardStats } from "@/lib/services/dashboard-service";
import { jsonError, jsonOk } from "@/lib/utils/api-response";

export async function GET() {
  try {
    const stats = await getDashboardStats();
    return jsonOk(stats);
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "Unable to load dashboard.",
      500,
    );
  }
}
