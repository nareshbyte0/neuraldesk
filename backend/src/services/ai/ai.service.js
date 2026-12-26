import { env } from "../../config/env.js";
import { generateOpenAIText, streamOpenAIText } from "./openai.service.js";
import { generateGeminiText, streamGeminiText } from "./gemini.service.js";

export function getAIStatus() {
  return {
    activeProvider: env.aiProvider,
    openaiConfigured: Boolean(env.openaiApiKey),
    geminiConfigured: Boolean(env.geminiApiKey),
    openaiChatModel: env.openaiChatModel,
    openaiEmbeddingModel: env.openaiEmbeddingModel,
    geminiChatModel: env.geminiChatModel,
  };
}

export async function generateText({
  prompt,
  systemPrompt = "",
  provider = env.aiProvider,
}) {
  try {
    if (provider === "gemini") {
      return await generateGeminiText({ prompt, systemPrompt });
    }
    return await generateOpenAIText({ prompt, systemPrompt });
  } catch (err) {
    if (provider === "gemini" && env.openaiApiKey && (err.status === 403 || err.status === 429 || String(err.message).includes("403"))) {
      console.warn("[AI] Gemini unavailable, falling back to OpenAI.");
      return await generateOpenAIText({ prompt, systemPrompt });
    }
    if (err.status === 429) {
      const quotaErr = new Error("AI provider quota or rate limit exceeded. Please try again shortly.");
      quotaErr.statusCode = 429;
      throw quotaErr;
    }
    throw err;
  }
}

export async function streamText({
  prompt,
  systemPrompt = "",
  provider = env.aiProvider,
  onToken,
}) {
  try {
    if (provider === "gemini") {
      return await streamGeminiText({ prompt, systemPrompt, onToken });
    }
    return await streamOpenAIText({ prompt, systemPrompt, onToken });
  } catch (err) {
    if (provider === "gemini" && env.openaiApiKey && (err.status === 403 || err.status === 429 || String(err.message).includes("403"))) {
      console.warn("[AI] Gemini stream unavailable, falling back to OpenAI.");
      return await streamOpenAIText({ prompt, systemPrompt, onToken });
    }
    if (err.status === 429) {
      const quotaErr = new Error("AI provider quota or rate limit exceeded. Please try again shortly.");
      quotaErr.statusCode = 429;
      throw quotaErr;
    }
    throw err;
  }
}
