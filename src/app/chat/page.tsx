"use client";

import { Copy, LoaderCircle, Send } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { MarkdownMessage } from "@/components/chat/markdown-message";
import { SourceCards } from "@/components/chat/source-cards";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { apiRequest } from "@/lib/client/api";
import type { SourceReference } from "@/types/chat";

type ChatMessage = {
  id?: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  sources?: SourceReference[];
};

type Conversation = {
  id: string;
  title: string;
  messages: ChatMessage[];
};

type DocumentOption = {
  id: string;
  originalName: string;
  status: string;
};

function ChatAssistant() {
  const searchParams = useSearchParams();
  const initialConversationId = searchParams.get("conversationId");
  const [conversationId, setConversationId] = useState<string | null>(
    initialConversationId,
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [documents, setDocuments] = useState<DocumentOption[]>([]);
  const [documentId, setDocumentId] = useState("");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<DocumentOption[]>("/api/documents")
      .then((rows) => setDocuments(rows.filter((row) => row.status === "COMPLETED")))
      .catch(() => setDocuments([]));
  }, []);

  useEffect(() => {
    if (!initialConversationId) {
      return;
    }

    apiRequest<Conversation>(`/api/chat/${initialConversationId}`)
      .then((conversation) => {
        setConversationId(conversation.id);
        setMessages(conversation.messages);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Unable to load conversation.");
      });
  }, [initialConversationId]);

  const canSend = useMemo(
    () => question.trim().length > 0 && !loading,
    [question, loading],
  );

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSend) return;

    const currentQuestion = question.trim();
    setQuestion("");
    setLoading(true);
    setError(null);
    setMessages((current) => [...current, { role: "USER", content: currentQuestion }]);

    try {
      const result = await apiRequest<{
        conversationId: string;
        answer: string;
        sources: SourceReference[];
      }>("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: currentQuestion,
          conversationId,
          documentId: documentId || undefined,
        }),
      });

      setConversationId(result.conversationId);
      setMessages((current) => [
        ...current,
        {
          role: "ASSISTANT",
          content: result.answer,
          sources: result.sources,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to generate an answer.");
    } finally {
      setLoading(false);
    }
  }

  async function copyAnswer(content: string) {
    await navigator.clipboard.writeText(content);
  }

  return (
    <div className="flex min-h-[70vh] flex-col">
      <PageHeader
        title="AI Chat Assistant"
        description="Ask technical questions grounded in your uploaded documentation."
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <select
          value={documentId}
          onChange={(event) => setDocumentId(event.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-sm"
        >
          <option value="">All documents</option>
          {documents.map((document) => (
            <option key={document.id} value={document.id}>
              {document.originalName}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setConversationId(null);
            setMessages([]);
            setError(null);
          }}
          className="rounded-lg border border-border px-4 py-2 text-sm"
        >
          New conversation
        </button>
      </div>

      <div className="flex-1 space-y-4 rounded-xl border border-border bg-card p-4">
        {messages.length === 0 ? (
          <EmptyState
            title="Ask a documentation question"
            description="Answers use retrieved chunks and include real source references."
          />
        ) : (
          messages.map((message, index) => (
            <article
              key={message.id ?? `${message.role}-${index}`}
              className={`rounded-xl p-4 ${
                message.role === "USER" ? "bg-blue-50 dark:bg-blue-950/40" : "bg-background"
              }`}
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  {message.role === "USER" ? "You" : "Assistant"}
                </p>
                {message.role === "ASSISTANT" ? (
                  <button
                    type="button"
                    onClick={() => void copyAnswer(message.content)}
                    className="inline-flex items-center gap-1 text-xs text-muted hover:text-foreground"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </button>
                ) : null}
              </div>
              {message.role === "ASSISTANT" ? (
                <MarkdownMessage content={message.content} />
              ) : (
                <p className="text-sm">{message.content}</p>
              )}
              {message.role === "ASSISTANT" ? (
                <SourceCards sources={message.sources ?? []} />
              ) : null}
            </article>
          ))
        )}

        {loading ? (
          <p className="inline-flex items-center gap-2 text-sm text-muted">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Retrieving documentation and generating a local answer...
          </p>
        ) : null}
      </div>

      {error ? (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <form onSubmit={(event) => void onSubmit(event)} className="mt-4 flex gap-3">
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={2}
          placeholder="Ask about the uploaded documentation"
          className="min-h-12 flex-1 rounded-lg border border-border bg-card px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={!canSend}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          Send
        </button>
      </form>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading chat...</p>}>
      <ChatAssistant />
    </Suspense>
  );
}
