import crypto from "crypto";
import { createRequire } from "module";
import mammoth from "mammoth";
import { Document } from "../models/Document.model.js";
import { readStoredFileBuffer } from "./file.service.js";
import { generateEmbeddings } from "./embedding.service.js";
import { upsertChunkVectors } from "./vector.service.js";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

function chunkText(text, chunkSize = 1200, overlap = 200) {
  const cleaned = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!cleaned) return [];

  const chunks = [];
  let start = 0;
  let index = 0;

  while (start < cleaned.length) {
    const end = Math.min(start + chunkSize, cleaned.length);
    const slice = cleaned.slice(start, end).trim();
    if (slice) {
      chunks.push({ index, content: slice, pageNumber: null });
      index += 1;
    }
    if (end >= cleaned.length) break;
    start = end - overlap;
  }

  return chunks;
}

export async function extractTextFromDocument(doc, bufferOverride = null) {
  const buffer = bufferOverride || (await readStoredFileBuffer(doc.storagePath));

  if (doc.fileType === "PDF") {
    const parsed = await pdfParse(buffer);
    return parsed.text || "";
  }

  if (doc.fileType === "DOCX") {
    const result = await mammoth.extractRawText({ buffer });
    return result.value || "";
  }

  return buffer.toString("utf8");
}

export async function processDocument(documentId, bufferOverride = null) {
  const doc = await Document.findById(documentId);
  if (!doc) return null;

  try {
    doc.status = "PROCESSING";
    doc.errorMessage = null;
    await doc.save();

    const rawText = await extractTextFromDocument(doc, bufferOverride);
    const chunks = chunkText(rawText);

    if (chunks.length === 0) {
      throw new Error("No extractable text found in document.");
    }

    const embeddings = await generateEmbeddings(
      chunks.map((c) => c.content),
      { userId: doc.uploadedById, workspaceId: doc.workspaceId }
    );

    const pointIds = [];
    const points = chunks.map((chunk, i) => {
      const pointId = crypto.randomUUID();
      pointIds.push(pointId);
      return {
        id: pointId,
        vector: embeddings[i],
        payload: {
          documentId: String(doc._id),
          workspaceId: String(doc.workspaceId),
          userId: String(doc.uploadedById),
          documentName: doc.name,
          chunkIndex: chunk.index,
          pageNumber: chunk.pageNumber,
          content: chunk.content,
        },
      };
    });

    await upsertChunkVectors(points);

    doc.qdrantPointIds = pointIds;
    doc.chunkCount = chunks.length;
    doc.status = "COMPLETED";
    await doc.save();

    return doc;
  } catch (err) {
    doc.status = "FAILED";
    doc.errorMessage = err.message;
    await doc.save();
    return doc;
  }
}
