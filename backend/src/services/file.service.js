import fs from "fs/promises";
import path from "path";
import { env } from "../config/env.js";

const uploadRoot = path.resolve(process.cwd(), env.uploadDir);

export function resolveStoredPath(filename) {
  return path.join(uploadRoot, path.basename(filename));
}

export async function deleteStoredFile(storagePath) {
  if (!storagePath) return;
  try {
    await fs.unlink(resolveStoredPath(storagePath));
  } catch (err) {
    if (err.code !== "ENOENT") {
      console.warn("[Storage] Failed to delete file:", err.message);
    }
  }
}
