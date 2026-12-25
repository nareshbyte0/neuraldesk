import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";

let geminiClient = null;

export function getGeminiClient() {
  if (!geminiClient && env.geminiApiKey) {
    geminiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return geminiClient;
}

export async function generateGeminiText({ prompt, systemPrompt = "" }) {
  const client = getGeminiClient();
  if (!client) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
  const response = await client.models.generateContent({
    model: env.geminiChatModel,
    contents: fullPrompt,
  });

  return {
    text: response.text || "",
    usage: response.usageMetadata || null,
    provider: "gemini",
    model: env.geminiChatModel,
  };
}
