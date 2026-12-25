import { WorkspaceMember } from "../models/WorkspaceMember.model.js";

export async function assertWorkspaceAccess(userId, workspaceId, allowedRoles = ["OWNER", "ADMIN", "MEMBER", "VIEWER"]) {
  const member = await WorkspaceMember.findOne({ workspaceId, userId }).lean();
  if (!member || !allowedRoles.includes(member.role)) {
    const err = new Error("Forbidden: you do not have access to this workspace.");
    err.statusCode = 403;
    throw err;
  }
  return member;
}

export function requireWorkspaceMember(allowedRoles = ["OWNER", "ADMIN", "MEMBER", "VIEWER"]) {
  return async (req, res, next) => {
    try {
      const workspaceId = req.params.id || req.params.workspaceId || req.body.workspaceId;
      if (!workspaceId) {
        return res.status(400).json({ success: false, message: "Workspace ID is required." });
      }
      req.workspaceMember = await assertWorkspaceAccess(req.user._id, workspaceId, allowedRoles);
      next();
    } catch (error) {
      next(error);
    }
  };
}
