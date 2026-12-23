import type { SourceReference } from "@/types/chat";

export function SourceCards({ sources }: { sources: SourceReference[] }) {
  if (sources.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        Sources
      </p>
      {sources.map((source) => (
        <article
          key={source.chunkId}
          className="rounded-lg border border-border bg-background p-3"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-medium text-foreground">{source.originalName}</span>
            <span>Page {source.pageNumber ?? "n/a"}</span>
            <span>Chunk {source.chunkIndex ?? "n/a"}</span>
            <span>Score {source.score.toFixed(2)}</span>
          </div>
          <p className="mt-2 text-sm text-foreground">{source.snippet}</p>
        </article>
      ))}
    </div>
  );
}
