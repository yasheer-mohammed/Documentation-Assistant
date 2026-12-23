"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/ui/page-header";

export default function DocumentUploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      setError("Choose a PDF, TXT, or Markdown file.");
      return;
    }

    setUploading(true);
    setError(null);
    setProgress(15);
    setStatus("Uploading and processing locally...");

    try {
      const formData = new FormData();
      formData.append("file", file);
      setProgress(40);

      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      const payload = await response.json();
      setProgress(90);

      if (!payload.success) {
        throw new Error(payload.error?.message || "Upload failed.");
      }

      setProgress(100);
      setStatus(`Processed ${payload.data.originalName} into ${payload.data.totalChunks} chunks.`);
      router.push(`/documents/${payload.data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
      setStatus(null);
      setProgress(0);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Document Upload"
        description="Upload technical documentation for local extraction, chunking, and embedding."
      />

      <form
        onSubmit={(event) => void onSubmit(event)}
        className="max-w-2xl rounded-xl border border-border bg-card p-6"
      >
        <label className="block text-sm font-medium">PDF, TXT, or Markdown</label>
        <input
          type="file"
          accept=".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown"
          className="mt-3 block w-full text-sm"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <p className="mt-2 text-xs text-muted">
          Files stay on this machine. Maximum size is configured by MAX_FILE_SIZE_MB.
        </p>

        {progress > 0 ? (
          <div className="mt-4">
            <div className="h-2 overflow-hidden rounded-full bg-background">
              <div
                className="h-full bg-accent transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-muted">{status}</p>
          </div>
        ) : null}

        {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}

        <div className="mt-6 flex gap-3">
          <button
            type="submit"
            disabled={uploading}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground disabled:opacity-60"
          >
            {uploading ? "Processing..." : "Upload document"}
          </button>
          <Link href="/documents" className="rounded-lg border border-border px-4 py-2 text-sm">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
