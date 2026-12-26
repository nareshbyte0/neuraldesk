import { env } from "../config/env.js";
import { getOpenAIClient } from "./ai/openai.service.js";
import { getGeminiClient } from "./ai/gemini.service.js";
import { UsageLog } from "../models/UsageLog.model.js";

export async function generateEmbeddings(texts, { userId, workspaceId } = {}) {
  const inputs = Array.isArray(texts) ? texts : [texts];
  if (inputs.length === 0) return [];

  const useGemini = env.aiProvider === "gemini" || (!env.openaiApiKey && Boolean(env.geminiApiKey));

  if (useGemini) {
    const gemini = getGeminiClient();
    if (!gemini) {
      throw new Error("GEMINI_API_KEY is required for generating embeddings.");
    }

    const vectors = [];
    for (const text of inputs) {
      const res = await gemini.models.embedContent({
        model: "gemini-embedding-001",
        contents: text,
        config: { outputDimensionality: 1536 },
      });
      vectors.push(res.embeddings?.[0]?.values || []);
    }

    if (userId) {
      await UsageLog.create({
        userId,
        workspaceId: workspaceId || null,
        operation: "EMBEDDING",
        provider: "gemini",
        model: "gemini-embedding-001",
        inputTokens: 0,
        outputTokens: 0,
        estimatedCost: 0,
      }).catch(() => {});
    }

    return vectors;
  }

  const client = getOpenAIClient();
  if (!client) {
    throw new Error("OPENAI_API_KEY is required for generating embeddings.");
  }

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
