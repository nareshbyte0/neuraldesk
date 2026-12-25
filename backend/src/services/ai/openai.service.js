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
    inputTokens: response.usage?.prompt_tokens || 0,
    outputTokens: response.usage?.completion_tokens || 0,
    provider: "openai",
    model: env.openaiChatModel,
  };
}

export async function streamOpenAIText({ prompt, systemPrompt = "", onToken }) {
  const client = getOpenAIClient();
  if (!client) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const messages = [];
  if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
  messages.push({ role: "user", content: prompt });

  const stream = await client.chat.completions.create({
    model: env.openaiChatModel,
    messages,
    stream: true,
    stream_options: { include_usage: true },
  });

  let fullText = "";
  let inputTokens = 0;
  let outputTokens = 0;

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content || "";
    if (delta) {
      fullText += delta;
      onToken(delta);
    }
    if (chunk.usage) {
      inputTokens = chunk.usage.prompt_tokens || 0;
      outputTokens = chunk.usage.completion_tokens || 0;
    }
  }

  return {
    text: fullText,
    inputTokens,
    outputTokens,
    provider: "openai",
    model: env.openaiChatModel,
  };
}
