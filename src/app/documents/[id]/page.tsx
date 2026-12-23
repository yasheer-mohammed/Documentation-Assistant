"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiRequest } from "@/lib/client/api";

type DocumentDetails = {
  id: string;
  originalName: string;
  filename: string;
  fileType: string;
  fileSize: number;
  fileHash: string;
  status: string;
  totalChunks: number;
  errorMessage: string | null;
  createdAt: string;
  chunks: Array<{
    id: string;
    chunkIndex: number;
    pageNumber: number | null;
    content: string;
  }>;
};

export default function DocumentDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [document, setDocument] = useState<DocumentDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<DocumentDetails>(`/api/documents/${id}`)
      .then(setDocument)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Unable to load document.");
      });
  }, [id]);

  return (
    <div>
      <PageHeader
        title={document?.originalName ?? "Document details"}
        description="Inspect processing status, metadata, and extracted chunks."
      />
      <Link href="/documents" className="mb-4 inline-block text-sm text-accent hover:underline">
        Back to library
      </Link>

      {error ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      {!document && !error ? <p className="text-sm text-muted">Loading document...</p> : null}

      {document ? (
        <div className="space-y-6">
          <section className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted">Status</p>
              <div className="mt-1">
                <StatusBadge status={document.status} />
              </div>
            </div>
            <div>
              <p className="text-xs text-muted">Type / size</p>
              <p className="mt-1 text-sm">
                {document.fileType.toUpperCase()} · {(document.fileSize / 1024).toFixed(1)} KB
              </p>
            </div>
            <div>
              <p className="text-xs text-muted">Chunks</p>
              <p className="mt-1 text-sm">{document.totalChunks}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Uploaded</p>
              <p className="mt-1 text-sm">{new Date(document.createdAt).toLocaleString()}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-muted">File hash</p>
              <p className="mt-1 break-all font-mono text-xs">{document.fileHash}</p>
            </div>
            {document.errorMessage ? (
              <p className="sm:col-span-2 text-sm text-rose-600">{document.errorMessage}</p>
            ) : null}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-medium">Extracted chunks</h2>
            {document.chunks.map((chunk) => (
              <article key={chunk.id} className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs text-muted">
                  Chunk {chunk.chunkIndex} · Page {chunk.pageNumber ?? "n/a"}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm">{chunk.content}</p>
              </article>
            ))}
          </section>
        </div>
      ) : null}
    </div>
  );
}
