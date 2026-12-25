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
    inputTokens: response.usageMetadata?.promptTokenCount || 0,
    outputTokens: response.usageMetadata?.candidatesTokenCount || 0,
    provider: "gemini",
    model: env.geminiChatModel,
  };
}

export async function streamGeminiText({ prompt, systemPrompt = "", onToken }) {
  const client = getGeminiClient();
  if (!client) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
  const stream = await client.models.generateContentStream({
    model: env.geminiChatModel,
    contents: fullPrompt,
  });

  let fullText = "";
  let inputTokens = 0;
  let outputTokens = 0;

  for await (const chunk of stream) {
    const delta = chunk.text || "";
    if (delta) {
      fullText += delta;
      onToken(delta);
    }
    if (chunk.usageMetadata) {
      inputTokens = chunk.usageMetadata.promptTokenCount || 0;
      outputTokens = chunk.usageMetadata.candidatesTokenCount || 0;
    }
  }

  return {
    text: fullText,
    inputTokens,
    outputTokens,
    provider: "gemini",
    model: env.geminiChatModel,
  };
}
