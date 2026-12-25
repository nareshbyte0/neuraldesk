import { env } from "../config/env.js";
import { getOpenAIClient } from "./ai/openai.service.js";
import { UsageLog } from "../models/UsageLog.model.js";

export async function generateEmbeddings(texts, { userId, workspaceId } = {}) {
  const client = getOpenAIClient();
  if (!client) {
    throw new Error("OPENAI_API_KEY is required for generating embeddings.");
  }

  const inputs = Array.isArray(texts) ? texts : [texts];
  if (inputs.length === 0) return [];

  const response = await client.embeddings.create({
    model: env.openaiEmbeddingModel,
    input: inputs,
  });

  if (userId && response.usage) {
    await UsageLog.create({
      userId,
      workspaceId: workspaceId || null,
      operation: "EMBEDDING",
      provider: "openai",
      model: env.openaiEmbeddingModel,
      inputTokens: response.usage.prompt_tokens || 0,
      outputTokens: 0,
      estimatedCost: ((response.usage.prompt_tokens || 0) / 1_000_000) * 0.02,
    }).catch(() => {});
  }

  return response.data.map((d) => d.embedding);
}
