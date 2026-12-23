"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiRequest } from "@/lib/client/api";

type DocumentRow = {
  id: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  status: string;
  totalChunks: number;
  errorMessage: string | null;
  createdAt: string;
};

export default function DocumentsPage() {
  const [query, setQuery] = useState("");
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load(search = query) {
    setLoading(true);
    setError(null);
    try {
      const suffix = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
      const data = await apiRequest<DocumentRow[]>(`/api/documents${suffix}`);
      setDocuments(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load documents.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    apiRequest<DocumentRow[]>("/api/documents")
      .then((data) => {
        if (!cancelled) setDocuments(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load documents.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function onDelete(id: string, name: string) {
    if (!window.confirm(`Delete "${name}" and its embeddings?`)) {
      return;
    }

    try {
      await apiRequest(`/api/documents/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete document.");
    }
  }

  return (
    <div>
      <PageHeader
        title="Documentation Library"
        description="Browse, search, and manage uploaded technical documents."
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search documents"
          className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground"
        >
          Search
        </button>
        <Link
          href="/documents/upload"
          className="rounded-lg border border-border px-4 py-2 text-center text-sm"
        >
          Upload
        </Link>
      </div>

      {error ? (
        <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      {loading ? <p className="text-sm text-muted">Loading documents...</p> : null}

      {!loading && documents.length === 0 ? (
        <EmptyState
          title="No documents uploaded yet"
          description="Upload PDF, TXT, or Markdown files to start building the local knowledge base."
        />
      ) : null}

      {documents.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-border text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Chunks</th>
                <th className="px-4 py-3 font-medium">Uploaded</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((document) => (
                <tr key={document.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/documents/${document.id}`} className="font-medium hover:underline">
                      {document.originalName}
                    </Link>
                    {document.errorMessage ? (
                      <p className="mt-1 text-xs text-rose-600">{document.errorMessage}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 uppercase">{document.fileType}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={document.status} />
                  </td>
                  <td className="px-4 py-3">{document.totalChunks}</td>
                  <td className="px-4 py-3 text-muted">
                    {new Date(document.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void onDelete(document.id, document.originalName)}
                      className="text-sm text-rose-600 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
