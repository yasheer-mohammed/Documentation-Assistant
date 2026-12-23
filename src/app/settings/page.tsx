"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";

type Health = {
  status: string;
  database: { ok: boolean; database?: string; error?: string };
  pgvector: { ok: boolean; version?: string; error?: string };
  ollama: { ok: boolean; baseUrl: string; model: string; error?: string };
};

const settings = [
  { label: "Embedding model", value: "Xenova/all-MiniLM-L6-v2" },
  { label: "Vector dimensions", value: "384" },
  { label: "Chunk size", value: "1000" },
  { label: "Chunk overlap", value: "200" },
  { label: "Top-K retrieval", value: "5" },
  { label: "Similarity threshold", value: "0.25" },
];

export default function SettingsPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then(async (response) => {
        const payload = await response.json();
        if (!payload.success) {
          throw new Error(payload.error?.message || "Health check failed.");
        }
        setHealth(payload.data);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Health check failed.");
      });
  }, []);

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Runtime configuration is loaded from local environment variables."
      />

      {error ? (
        <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="mb-6 overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <tbody>
            <tr className="border-b border-border">
              <th className="px-4 py-3 font-medium">Application</th>
              <td className="px-4 py-3 text-muted">{health?.status ?? "Checking..."}</td>
            </tr>
            <tr className="border-b border-border">
              <th className="px-4 py-3 font-medium">PostgreSQL</th>
              <td className="px-4 py-3 text-muted">
                {health?.database.ok
                  ? health.database.database
                  : health?.database.error ?? "Checking..."}
              </td>
            </tr>
            <tr className="border-b border-border">
              <th className="px-4 py-3 font-medium">pgvector</th>
              <td className="px-4 py-3 text-muted">
                {health?.pgvector.ok
                  ? health.pgvector.version
                  : health?.pgvector.error ?? "Checking..."}
              </td>
            </tr>
            <tr className="border-b border-border">
              <th className="px-4 py-3 font-medium">Ollama URL</th>
              <td className="px-4 py-3 text-muted">
                {health?.ollama.baseUrl ?? "Checking..."}
              </td>
            </tr>
            <tr>
              <th className="px-4 py-3 font-medium">Ollama model</th>
              <td className="px-4 py-3 text-muted">
                {health?.ollama.ok
                  ? health.ollama.model
                  : health?.ollama.error ?? "Checking..."}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <tbody>
            {settings.map((item) => (
              <tr key={item.label} className="border-b border-border last:border-0">
                <th className="px-4 py-3 font-medium">{item.label}</th>
                <td className="px-4 py-3 text-muted">{item.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
