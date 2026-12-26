import path from "path";
import multer from "multer";
import { env } from "../config/env.js";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".docx", ".txt", ".md"]);
const ALLOWED_MIMES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
  "application/octet-stream",
]);

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIMES.has(file.mimetype)) {
    const err = new Error("Unsupported file type. Allowed: PDF, DOCX, TXT, MD.");
    err.statusCode = 400;
    return cb(err);
  }
  cb(null, true);
}

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: env.maxFileSize },
});
