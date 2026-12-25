import { env } from "../config/env.js";
import { getQdrantClient } from "../config/qdrant.js";

let collectionReady = false;

export async function ensureQdrantCollection() {
  if (collectionReady) return;
  const client = getQdrantClient();
  if (!client) throw new Error("Qdrant client is not configured.");

  const { collections } = await client.getCollections();
  const exists = collections.some((c) => c.name === env.qdrantCollection);

  if (!exists) {
    await client.createCollection(env.qdrantCollection, {
      vectors: { size: 1536, distance: "Cosine" },
    });
    await client.createPayloadIndex(env.qdrantCollection, {
      field_name: "workspaceId",
      field_schema: "keyword",
    });
    await client.createPayloadIndex(env.qdrantCollection, {
      field_name: "documentId",
      field_schema: "keyword",
    });
  }

  collectionReady = true;
}

export async function upsertChunkVectors(points) {
  if (!points.length) return;
  await ensureQdrantCollection();
  const client = getQdrantClient();
  await client.upsert(env.qdrantCollection, { wait: true, points });
}

export async function searchChunkVectors({ vector, workspaceId, documentIds = [], limit = 8 }) {
  await ensureQdrantCollection();
  const client = getQdrantClient();

  const must = [{ key: "workspaceId", match: { value: String(workspaceId) } }];
  if (documentIds.length > 0) {
    must.push({ key: "documentId", match: { any: documentIds.map(String) } });
  }

  const res = await client.query(env.qdrantCollection, {
    query: vector,
    filter: { must },
    limit,
    with_payload: true,
  });

  return res.points || [];
}

export async function deleteChunkVectors(pointIds = []) {
  if (!pointIds.length) return;
  const client = getQdrantClient();
  if (!client) return;
  try {
    await client.delete(env.qdrantCollection, { wait: true, points: pointIds });
  } catch (err) {
    console.warn("[Qdrant] Delete vectors warning:", err.message);
  }
}
