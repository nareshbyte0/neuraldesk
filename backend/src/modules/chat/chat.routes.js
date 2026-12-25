import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireWorkspaceMember } from "../../middleware/workspace.middleware.js";
import * as ctrl from "./chat.controller.js";

const router = Router();

router.use(requireAuth);

router.post("/workspaces/:id/conversations", requireWorkspaceMember(), ctrl.createConversation);
router.get("/workspaces/:id/conversations", requireWorkspaceMember(), ctrl.listWorkspaceConversations);

router.get("/conversations/:convId", ctrl.getConversation);
router.patch("/conversations/:convId", ctrl.renameConversation);
router.delete("/conversations/:convId", ctrl.deleteConversation);

router.post("/conversations/:convId/messages", ctrl.sendMessage);
router.post("/conversations/:convId/messages/stream", ctrl.streamMessage);

export default router;
