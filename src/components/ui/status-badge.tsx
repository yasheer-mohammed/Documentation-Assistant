const STYLES: Record<string, string> = {
  COMPLETED: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  PROCESSING: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  PENDING: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  FAILED: "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        STYLES[status] ?? "bg-background text-muted"
      }`}
    >
      {status}
    </span>
  );
}
