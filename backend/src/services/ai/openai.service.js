import OpenAI from "openai";
import { env } from "../../config/env.js";

let openaiClient = null;

export function getOpenAIClient() {
  if (!openaiClient && env.openaiApiKey) {
    openaiClient = new OpenAI({ apiKey: env.openaiApiKey });
  }
  return openaiClient;
}

export async function generateOpenAIText({ prompt, systemPrompt = "" }) {
  const client = getOpenAIClient();
  if (!client) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const messages = [];
  if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
  messages.push({ role: "user", content: prompt });

  const response = await client.chat.completions.create({
    model: env.openaiChatModel,
    messages,
  });

  return {
    text: response.choices[0]?.message?.content || "",
    usage: response.usage || null,
    provider: "openai",
    model: env.openaiChatModel,
  };
}
