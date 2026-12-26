import path from "path";
import { env } from "../../config/env.js";
import { Document } from "../../models/Document.model.js";
import { assertWorkspaceAccess } from "../../middleware/workspace.middleware.js";
import {
  deleteStoredFile,
  readStoredFileBuffer,
  resolveStoredPath,
  saveUploadedFile,
} from "../../services/file.service.js";
import { deleteChunkVectors } from "../../services/vector.service.js";
import { processDocument } from "../../services/document-processing.service.js";

function mapFileType(originalname) {
  const ext = path.extname(originalname).toLowerCase();
  if (ext === ".pdf") return "PDF";
  if (ext === ".docx") return "DOCX";
  if (ext === ".md") return "MD";
  return "TXT";
}

export async function uploadDocument(req, res, next) {
  try {
    const workspaceId = req.params.id;
    const count = await Document.countDocuments({ workspaceId });
    if (count >= env.maxDocsPerWorkspace) {
      if (req.file) await deleteStoredFile(req.file.filename);
      return res.status(400).json({
        success: false,
        message: `Workspace document limit (${env.maxDocsPerWorkspace}) reached.`,
      });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: "No document file uploaded." });
    }

    const { storagePath } = await saveUploadedFile(req.file);

    const doc = await Document.create({
      name: req.file.originalname,
      fileType: mapFileType(req.file.originalname),
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storagePath,
      status: "UPLOADED",
      workspaceId,
      collectionId: req.body.collectionId || null,
      uploadedById: req.user._id,
    });

    const processed = await processDocument(doc._id, req.file.buffer);
    res.status(201).json({ success: true, document: processed || doc });
  } catch (err) {
    next(err);
  }
}

export async function listWorkspaceDocuments(req, res, next) {
  try {
    const { status, collectionId } = req.query;
    const query = { workspaceId: req.params.id };
    if (status) query.status = status;
    if (collectionId) query.collectionId = collectionId;

    const documents = await Document.find(query)
      .populate("collectionId", "name")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ success: true, documents });
  } catch (err) {
    next(err);
  }
}

export async function getDocument(req, res, next) {
  try {
    const doc = await Document.findById(req.params.docId).populate("collectionId", "name").lean();
    if (!doc) {
      return res.status(404).json({ success: false, message: "Document not found." });
    }
    await assertWorkspaceAccess(req.user._id, doc.workspaceId);
    res.status(200).json({ success: true, document: doc });
  } catch (err) {
    next(err);
  }
}

export async function downloadDocument(req, res, next) {
  try {
    const doc = await Document.findById(req.params.docId).lean();
    if (!doc) {
      return res.status(404).json({ success: false, message: "Document not found." });
    }
    await assertWorkspaceAccess(req.user._id, doc.workspaceId);
    if (doc.storagePath.startsWith("http://") || doc.storagePath.startsWith("https://")) {
      const buffer = await readStoredFileBuffer(doc.storagePath);
      const disposition = req.query.preview === "true" ? "inline" : "attachment";
      res.setHeader("Content-Type", doc.mimeType || "application/octet-stream");
      res.setHeader(
        "Content-Disposition",
        `${disposition}; filename="${encodeURIComponent(doc.name)}"`
      );
      return res.send(buffer);
    }
    res.download(resolveStoredPath(doc.storagePath), doc.name);
  } catch (err) {
    next(err);
  }
}

export async function retryDocument(req, res, next) {
  try {
    const doc = await Document.findById(req.params.docId);
    if (!doc) {
      return res.status(404).json({ success: false, message: "Document not found." });
    }
    await assertWorkspaceAccess(req.user._id, doc.workspaceId, ["OWNER", "ADMIN", "MEMBER"]);
    await deleteChunkVectors(doc.qdrantPointIds);
    doc.qdrantPointIds = [];
    await doc.save();

    const processed = await processDocument(doc._id);
    res.status(200).json({ success: true, document: processed });
  } catch (err) {
    next(err);
  }
}

export async function deleteDocument(req, res, next) {
  try {
    const doc = await Document.findById(req.params.docId);
    if (!doc) {
      return res.status(404).json({ success: false, message: "Document not found." });
    }
    await assertWorkspaceAccess(req.user._id, doc.workspaceId, ["OWNER", "ADMIN", "MEMBER"]);

    await deleteChunkVectors(doc.qdrantPointIds);
    await deleteStoredFile(doc.storagePath);
    await doc.deleteOne();

    res.status(200).json({ success: true, message: "Document deleted." });
  } catch (err) {
    next(err);
  }
}
