import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";

let geminiClient = null;

export function getGeminiClient() {
  if (!geminiClient && env.geminiApiKey) {
    geminiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return geminiClient;
}

function getCandidateModels() {
  const list = [
    env.geminiChatModel,
    "gemini-flash-latest",
    "gemini-flash-lite-latest",
    "gemma-4-31b-it",
    "gemma-4-26b-a4b-it",
  ].filter(Boolean);
  return [...new Set(list)];
}

function isRetryableModelError(err) {
  const msg = String(err?.message || "");
  return (
    err?.status === 503 ||
    err?.status === 429 ||
    err?.status === 404 ||
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand")
  );
}

export async function generateGeminiText({ prompt, systemPrompt = "" }) {
  const client = getGeminiClient();
  if (!client) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
  const models = getCandidateModels();
  let lastErr;

  for (const model of models) {
    try {
      const response = await client.models.generateContent({
        model,
        contents: fullPrompt,
      });

      return {
        text: response.text || "",
        inputTokens: response.usageMetadata?.promptTokenCount || 0,
        outputTokens: response.usageMetadata?.candidatesTokenCount || 0,
        provider: "gemini",
        model,
      };
    } catch (err) {
      lastErr = err;
      if (!isRetryableModelError(err)) throw err;
      console.warn(`[Gemini] ${model} failed (${err.status || "retryable"}), trying next model...`);
    }
  }

  throw lastErr;
}

export async function streamGeminiText({ prompt, systemPrompt = "", onToken }) {
  const client = getGeminiClient();
  if (!client) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
  const models = getCandidateModels();
  let lastErr;

  for (const model of models) {
    let streamedAny = false;
    try {
      const stream = await client.models.generateContentStream({
        model,
        contents: fullPrompt,
      });

      let fullText = "";
      let inputTokens = 0;
      let outputTokens = 0;

      for await (const chunk of stream) {
        const delta = chunk.text || "";
        if (delta) {
          streamedAny = true;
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
        model,
      };
    } catch (err) {
      lastErr = err;
      if (streamedAny || !isRetryableModelError(err)) throw err;
      console.warn(`[Gemini] Stream ${model} failed (${err.status || "retryable"}), trying next model...`);
    }
  }

  throw lastErr;
}
