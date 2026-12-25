import { env } from "../../config/env.js";
import { WorkspaceMember } from "../../models/WorkspaceMember.model.js";
import { Document } from "../../models/Document.model.js";
import { Conversation } from "../../models/Conversation.model.js";
import { UsageLog } from "../../models/UsageLog.model.js";

export async function getOverview(req, res, next) {
  try {
    const memberships = await WorkspaceMember.find({ userId: req.user._id }).lean();
    const workspaceIds = memberships.map((m) => m.workspaceId);

    const [totalDocuments, totalConversations, tokenAgg, recentDocs, recentConversations] =
      await Promise.all([
        Document.countDocuments({ workspaceId: { $in: workspaceIds } }),
        Conversation.countDocuments({ workspaceId: { $in: workspaceIds }, userId: req.user._id }),
        UsageLog.aggregate([
          { $match: { userId: req.user._id } },
          {
            $group: {
              _id: null,
              totalInputTokens: { $sum: "$inputTokens" },
              totalOutputTokens: { $sum: "$outputTokens" },
            },
          },
        ]),
        Document.find({ workspaceId: { $in: workspaceIds } })
          .sort({ createdAt: -1 })
          .limit(5)
          .populate("collectionId", "name")
          .lean(),
        Conversation.find({ workspaceId: { $in: workspaceIds }, userId: req.user._id })
          .sort({ updatedAt: -1 })
          .limit(5)
          .lean(),
      ]);

    const tokens = tokenAgg[0] || { totalInputTokens: 0, totalOutputTokens: 0 };

    res.status(200).json({
      success: true,
      overview: {
        totalWorkspaces: workspaceIds.length,
        totalDocuments,
        totalConversations,
        totalTokens: tokens.totalInputTokens + tokens.totalOutputTokens,
      },
      recentDocuments: recentDocs,
      recentConversations,
    });
  } catch (err) {
    next(err);
  }
}

export async function getUsage(req, res, next) {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [logs, dailyCount] = await Promise.all([
      UsageLog.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(30).lean(),
      UsageLog.countDocuments({
        userId: req.user._id,
        operation: { $ne: "EMBEDDING" },
        createdAt: { $gte: startOfDay },
      }),
    ]);

    res.status(200).json({
      success: true,
      dailyLimit: env.dailyAiRequestLimit,
      dailyUsed: dailyCount,
      logs,
    });
  } catch (err) {
    next(err);
  }
}
