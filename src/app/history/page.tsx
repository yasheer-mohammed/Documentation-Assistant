"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { apiRequest } from "@/lib/client/api";

type ConversationRow = {
  id: string;
  title: string;
  updatedAt: string;
  messageCount: number;
  lastMessage: { content: string } | null;
};

export default function HistoryPage() {
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const data = await apiRequest<ConversationRow[]>("/api/chat/history");
      setConversations(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load history.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    apiRequest<ConversationRow[]>("/api/chat/history")
      .then((data) => {
        if (!cancelled) setConversations(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load history.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function onDelete(id: string, title: string) {
    if (!window.confirm(`Delete conversation "${title}"?`)) {
      return;
    }

    try {
      await apiRequest(`/api/chat/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete conversation.");
    }
  }

  return (
    <div>
      <PageHeader
        title="Chat History"
        description="Review, continue, or delete previous conversations."
      />

      {error ? (
        <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      {loading ? <p className="text-sm text-muted">Loading conversations...</p> : null}

      {!loading && conversations.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          description="Questions and answers will be stored in PostgreSQL."
        />
      ) : null}

      <div className="space-y-3">
        {conversations.map((conversation) => (
          <article
            key={conversation.id}
            className="rounded-xl border border-border bg-card p-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-medium">{conversation.title}</h2>
                <p className="mt-1 text-xs text-muted">
                  {conversation.messageCount} messages ·{" "}
                  {new Date(conversation.updatedAt).toLocaleString()}
                </p>
                {conversation.lastMessage ? (
                  <p className="mt-2 line-clamp-2 text-sm text-muted">
                    {conversation.lastMessage.content}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-3">
                <Link
                  href={`/chat?conversationId=${conversation.id}`}
                  className="text-sm text-accent hover:underline"
                >
                  Continue
                </Link>
                <button
                  type="button"
                  onClick={() => void onDelete(conversation.id, conversation.title)}
                  className="text-sm text-rose-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
