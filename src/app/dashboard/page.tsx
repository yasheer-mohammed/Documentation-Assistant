"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiRequest } from "@/lib/client/api";

type DashboardStats = {
  totalDocuments: number;
  processedDocuments: number;
  failedDocuments: number;
  totalChunks: number;
  totalQuestions: number;
  totalConversations: number;
  recentDocuments: Array<{
    id: string;
    originalName: string;
    fileType: string;
    status: string;
    totalChunks: number;
    createdAt: string;
  }>;
  recentConversations: Array<{
    id: string;
    title: string;
    updatedAt: string;
    _count: { messages: number };
  }>;
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<DashboardStats>("/api/dashboard")
      .then(setStats)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Unable to load dashboard.");
      });
  }, []);

  const cards = stats
    ? [
        ["Documents", stats.totalDocuments],
        ["Processed", stats.processedDocuments],
        ["Failed", stats.failedDocuments],
        ["Chunks", stats.totalChunks],
        ["Questions", stats.totalQuestions],
        ["Conversations", stats.totalConversations],
      ]
    : [];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of uploaded documentation, processing status, and recent conversations."
      />

      {error ? (
        <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      {!stats && !error ? (
        <p className="text-sm text-muted">Loading dashboard...</p>
      ) : null}

      {stats ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map(([label, value]) => (
              <div key={label} className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm text-muted">{label}</p>
                <p className="mt-2 text-3xl font-semibold">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-lg font-medium">Recently uploaded documents</h2>
              {stats.recentDocuments.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No documents yet"
                    description="Upload PDF, TXT, or Markdown files to populate the knowledge base."
                  />
                </div>
              ) : (
                <ul className="mt-4 space-y-3">
                  {stats.recentDocuments.map((document) => (
                    <li key={document.id} className="flex items-center justify-between gap-3">
                      <Link href={`/documents/${document.id}`} className="text-sm font-medium hover:underline">
                        {document.originalName}
                      </Link>
                      <StatusBadge status={document.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-lg font-medium">Recent conversations</h2>
              {stats.recentConversations.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No conversations yet"
                    description="Ask a question in the chat assistant to create history."
                  />
                </div>
              ) : (
                <ul className="mt-4 space-y-3">
                  {stats.recentConversations.map((conversation) => (
                    <li key={conversation.id}>
                      <Link
                        href={`/chat?conversationId=${conversation.id}`}
                        className="text-sm font-medium hover:underline"
                      >
                        {conversation.title}
                      </Link>
                      <p className="text-xs text-muted">
                        {conversation._count.messages} messages
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
