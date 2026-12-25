import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireWorkspaceMember } from "../../middleware/workspace.middleware.js";
import { uploadMiddleware } from "../../middleware/upload.middleware.js";
import * as ctrl from "./document.controller.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/workspaces/:id/documents",
  requireWorkspaceMember(["OWNER", "ADMIN", "MEMBER"]),
  uploadMiddleware.single("file"),
  ctrl.uploadDocument
);
router.get("/workspaces/:id/documents", requireWorkspaceMember(), ctrl.listWorkspaceDocuments);

router.get("/documents/:docId", ctrl.getDocument);
router.get("/documents/:docId/download", ctrl.downloadDocument);
router.post("/documents/:docId/retry", ctrl.retryDocument);
router.delete("/documents/:docId", ctrl.deleteDocument);

export default router;
