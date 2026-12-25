import { assertWorkspaceAccess } from "../../middleware/workspace.middleware.js";
import { generateEmbeddings } from "../../services/embedding.service.js";
import { searchChunkVectors } from "../../services/vector.service.js";

export async function semanticSearch(req, res, next) {
  try {
    const { query, workspaceId, documentIds = [], limit = 10 } = req.body;
    if (!query?.trim() || !workspaceId) {
      return res.status(400).json({
        success: false,
        message: "Both query and workspaceId are required.",
      });
    }

    await assertWorkspaceAccess(req.user._id, workspaceId);

    const [vector] = await generateEmbeddings([query.trim()], {
      userId: req.user._id,
      workspaceId,
    });

    const hits = await searchChunkVectors({
      vector,
      workspaceId,
      documentIds,
      limit: Math.min(25, Number(limit) || 10),
    });

    const results = hits.map((h) => ({
      pointId: h.id,
      documentId: h.payload?.documentId,
      documentName: h.payload?.documentName || "Document",
      chunkIndex: h.payload?.chunkIndex ?? 0,
      pageNumber: h.payload?.pageNumber ?? null,
      score: Number((h.score || 0).toFixed(3)),
      snippet: h.payload?.content || "",
    }));

    res.status(200).json({ success: true, results });
  } catch (err) {
    next(err);
  }
}
