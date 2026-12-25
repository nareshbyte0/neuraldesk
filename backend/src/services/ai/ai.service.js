import { env } from "../../config/env.js";
import { generateOpenAIText } from "./openai.service.js";
import { generateGeminiText } from "./gemini.service.js";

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
  if (provider === "gemini") {
    return generateGeminiText({ prompt, systemPrompt });
  }
  return generateOpenAIText({ prompt, systemPrompt });
}
