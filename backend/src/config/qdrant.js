import { QdrantClient } from "@qdrant/js-client-rest";
import { env } from "./env.js";

let qdrantClient = null;

export function getQdrantClient() {
  if (!qdrantClient && env.qdrantUrl) {
    qdrantClient = new QdrantClient({
      url: env.qdrantUrl,
      checkCompatibility: false,
      ...(env.qdrantApiKey ? { apiKey: env.qdrantApiKey } : {}),
    });
  }
  return qdrantClient;
}

export async function checkQdrantConnection() {
  const client = getQdrantClient();
  if (!client) {
    return { configured: false, connected: false };
  }

  try {
    await Promise.race([
      client.getCollections(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Qdrant connection timeout")), 1500)
      ),
    ]);
    return {
      configured: true,
      connected: true,
      collection: env.qdrantCollection,
    };
  } catch (error) {
    return {
      configured: true,
      connected: false,
      error: error.message,
    };
  }
}
