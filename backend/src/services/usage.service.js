import { env } from "../config/env.js";
import { UsageLog } from "../models/UsageLog.model.js";

export async function assertDailyAiQuota(userId) {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const count = await UsageLog.countDocuments({
    userId,
    operation: { $ne: "EMBEDDING" },
    createdAt: { $gte: startOfDay },
  });

  if (count >= env.dailyAiRequestLimit) {
    const err = new Error(
      `Daily AI request limit (${env.dailyAiRequestLimit}) reached. Please try again tomorrow.`
    );
    err.statusCode = 429;
    throw err;
  }
}

export async function logAiUsage({
  userId,
  workspaceId = null,
  operation,
  provider,
  model,
  inputTokens = 0,
  outputTokens = 0,
}) {
  const estimatedCost =
    ((inputTokens || 0) / 1_000_000) * 0.15 + ((outputTokens || 0) / 1_000_000) * 0.6;

  return UsageLog.create({
    userId,
    workspaceId,
    operation,
    provider,
    model,
    inputTokens,
    outputTokens,
    estimatedCost,
  });
}
