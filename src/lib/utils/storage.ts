import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/utils/env";
import { getFileExtension } from "@/lib/utils/file-validation";

export function hashBuffer(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

export function getUploadDirectory(): string {
  return path.resolve(process.cwd(), env.uploadDir());
}

export function resolveStoredFilePath(filename: string): string {
  const uploadDir = getUploadDirectory();
  const resolved = path.resolve(uploadDir, filename);

  if (!resolved.startsWith(`${uploadDir}${path.sep}`) && resolved !== uploadDir) {
    throw new Error("Unsafe file path.");
  }

  return resolved;
}

export async function ensureUploadDirectory(): Promise<string> {
  const uploadDir = getUploadDirectory();
  await mkdir(uploadDir, { recursive: true });
  return uploadDir;
}

export async function storeUploadedFile(
  originalName: string,
  buffer: Buffer,
): Promise<{ filename: string; storagePath: string }> {
  await ensureUploadDirectory();
  const filename = `${randomUUID()}${getFileExtension(originalName)}`;
  const storagePath = resolveStoredFilePath(filename);
  await writeFile(storagePath, buffer);
  return { filename, storagePath };
}

export async function removeStoredFile(storagePath: string): Promise<void> {
  const resolved = path.resolve(storagePath);
  const uploadDir = getUploadDirectory();

  if (!resolved.startsWith(`${uploadDir}${path.sep}`)) {
    throw new Error("Refusing to delete a file outside the upload directory.");
  }

  await unlink(resolved).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") {
      throw error;
    }
  });
}
