import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireWorkspaceMember } from "../../middleware/workspace.middleware.js";
import * as ctrl from "./workspace.controller.js";

const router = Router();

router.use(requireAuth);

router.post("/", ctrl.createWorkspace);
router.get("/", ctrl.listWorkspaces);
router.get("/:id", requireWorkspaceMember(), ctrl.getWorkspace);
router.patch("/:id", requireWorkspaceMember(["OWNER", "ADMIN"]), ctrl.updateWorkspace);
router.delete("/:id", requireWorkspaceMember(["OWNER"]), ctrl.deleteWorkspace);

router.post("/:id/collections", requireWorkspaceMember(["OWNER", "ADMIN", "MEMBER"]), ctrl.createCollection);
router.get("/:id/collections", requireWorkspaceMember(), ctrl.listCollections);
router.delete("/collections/:collectionId", ctrl.deleteCollection);

export default router;
