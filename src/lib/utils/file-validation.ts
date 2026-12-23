import path from "node:path";
import { env } from "@/lib/utils/env";

export const ALLOWED_EXTENSIONS = [".pdf", ".txt", ".md", ".markdown"] as const;

export type AllowedFileType = "pdf" | "txt" | "md";

const MIME_TYPES: Record<AllowedFileType, string[]> = {
  pdf: ["application/pdf"],
  txt: ["text/plain"],
  md: ["text/markdown", "text/x-markdown", "text/plain"],
};

export class FileValidationError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "FileValidationError";
    this.status = status;
  }
}

export function getFileExtension(filename: string): string {
  return path.extname(filename).toLowerCase();
}

export function resolveFileType(filename: string): AllowedFileType {
  const extension = getFileExtension(filename);

  if (extension === ".pdf") return "pdf";
  if (extension === ".txt") return "txt";
  if (extension === ".md" || extension === ".markdown") return "md";

  throw new FileValidationError(
    "Unsupported file type. Upload a PDF, TXT, or Markdown file.",
  );
}

export function sanitizeOriginalName(filename: string): string {
  const base = path.basename(filename).replace(/[^\w.\- ()]/g, "_").trim();
  if (!base || base === "." || base === "..") {
    throw new FileValidationError("Invalid filename.");
  }
  return base;
}

export function validateUpload(file: {
  name: string;
  size: number;
  type?: string;
}): { originalName: string; fileType: AllowedFileType } {
  if (!file.name) {
    throw new FileValidationError("A file is required.");
  }

  const originalName = sanitizeOriginalName(file.name);
  const fileType = resolveFileType(originalName);
  const maxBytes = env.maxFileSizeMb() * 1024 * 1024;

  if (file.size <= 0) {
    throw new FileValidationError("The uploaded file is empty.");
  }

  if (file.size > maxBytes) {
    throw new FileValidationError(
      `File exceeds the ${env.maxFileSizeMb()} MB size limit.`,
      413,
    );
  }

  if (file.type && !MIME_TYPES[fileType].includes(file.type)) {
    throw new FileValidationError(
      `File MIME type "${file.type}" does not match the .${fileType} extension.`,
    );
  }

  return { originalName, fileType };
}
