type LogLevel = "info" | "warn" | "error";

function write(level: LogLevel, message: string, details?: unknown) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(details === undefined ? {} : { details }),
  };

  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
    return;
  }
  if (level === "warn") {
    console.warn(line);
    return;
  }
  console.log(line);
}

export const logger = {
  info: (message: string, details?: unknown) => write("info", message, details),
  warn: (message: string, details?: unknown) => write("warn", message, details),
  error: (message: string, details?: unknown) => write("error", message, details),
};
