import { Conversation } from "../../models/Conversation.model.js";
import { Message } from "../../models/Message.model.js";
import { assertWorkspaceAccess } from "../../middleware/workspace.middleware.js";
import { generateEmbeddings } from "../../services/embedding.service.js";
import { searchChunkVectors } from "../../services/vector.service.js";
import { generateText, streamText } from "../../services/ai/ai.service.js";
import { assertDailyAiQuota, logAiUsage } from "../../services/usage.service.js";

function buildRagPrompt(question, sources) {
  const contextText = sources
    .map(
      (s, idx) =>
        `[${idx + 1}] (${s.documentName}${s.pageNumber ? `, p.${s.pageNumber}` : ""}):\n${s.snippet}`
    )
    .join("\n\n");

  const systemPrompt = [
    "You are NeuralDesk, a source-grounded AI research assistant.",
    "Answer ONLY using the provided document excerpts when making document-specific claims.",
    "Cite sources inline using [1], [2], etc. matching the numbered excerpts.",
    "If the provided context does not contain enough information to answer, clearly state that the answer is not available in the uploaded documents.",
  ].join(" ");

  const prompt = `Context excerpts:\n${contextText || "No matching document excerpts found."}\n\nUser Question: ${question}`;
  return { systemPrompt, prompt };
}

async function retrieveContext({ question, workspaceId, documentIds, userId }) {
  const [queryVector] = await generateEmbeddings([question], { userId, workspaceId });
  const hits = await searchChunkVectors({
    vector: queryVector,
    workspaceId,
    documentIds,
    limit: 8,
  });

  return hits.map((h) => ({
    documentId: h.payload?.documentId,
    documentName: h.payload?.documentName || "Document",
    chunkIndex: h.payload?.chunkIndex ?? 0,
    pageNumber: h.payload?.pageNumber ?? null,
    relevanceScore: Number((h.score || 0).toFixed(3)),
    snippet: h.payload?.content || "",
  }));
}

export async function createConversation(req, res, next) {
  try {
    const { title = "New Conversation", documentIds = [] } = req.body;
    const conversation = await Conversation.create({
      title,
      workspaceId: req.params.id,
      userId: req.user._id,
      documentIds,
    });
    res.status(201).json({ success: true, conversation });
  } catch (err) {
    next(err);
  }
}

export async function listWorkspaceConversations(req, res, next) {
  try {
    const conversations = await Conversation.find({
      workspaceId: req.params.id,
      userId: req.user._id,
    })
      .sort({ updatedAt: -1 })
      .lean();
    res.status(200).json({ success: true, conversations });
  } catch (err) {
    next(err);
  }
}

export async function getConversation(req, res, next) {
  try {
    const conversation = await Conversation.findById(req.params.convId).lean();
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    await assertWorkspaceAccess(req.user._id, conversation.workspaceId);
    const messages = await Message.find({ conversationId: conversation._id })
      .sort({ createdAt: 1 })
      .lean();
    res.status(200).json({ success: true, conversation, messages });
  } catch (err) {
    next(err);
  }
}

export async function renameConversation(req, res, next) {
  try {
    const conversation = await Conversation.findById(req.params.convId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    await assertWorkspaceAccess(req.user._id, conversation.workspaceId);
    conversation.title = req.body.title?.trim() || conversation.title;
    await conversation.save();
    res.status(200).json({ success: true, conversation });
  } catch (err) {
    next(err);
  }
}

export async function deleteConversation(req, res, next) {
  try {
    const conversation = await Conversation.findById(req.params.convId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    await assertWorkspaceAccess(req.user._id, conversation.workspaceId);
    await Message.deleteMany({ conversationId: conversation._id });
    await conversation.deleteOne();
    res.status(200).json({ success: true, message: "Conversation deleted." });
  } catch (err) {
    next(err);
  }
}

export async function sendMessage(req, res, next) {
  try {
    const { content, provider } = req.body;
    if (!content?.trim()) {
      return res.status(400).json({ success: false, message: "Message content is required." });
    }

    const conversation = await Conversation.findById(req.params.convId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    await assertWorkspaceAccess(req.user._id, conversation.workspaceId);
    await assertDailyAiQuota(req.user._id);

    const userMsg = await Message.create({
      conversationId: conversation._id,
      role: "USER",
      content: content.trim(),
    });

    const sources = await retrieveContext({
      question: content.trim(),
      workspaceId: conversation.workspaceId,
      documentIds: conversation.documentIds,
      userId: req.user._id,
    });

    const { systemPrompt, prompt } = buildRagPrompt(content.trim(), sources);
    const aiResult = await generateText({ prompt, systemPrompt, provider });

    const assistantMsg = await Message.create({
      conversationId: conversation._id,
      role: "ASSISTANT",
      content: aiResult.text,
      provider: aiResult.provider,
      model: aiResult.model,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
      sources,
    });

    await logAiUsage({
      userId: req.user._id,
      workspaceId: conversation.workspaceId,
      operation: "CHAT",
      provider: aiResult.provider,
      model: aiResult.model,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
    });

    if (conversation.title === "New Conversation") {
      conversation.title = content.trim().slice(0, 60);
    }
    conversation.updatedAt = new Date();
    await conversation.save();

    res.status(201).json({ success: true, userMessage: userMsg, assistantMessage: assistantMsg });
  } catch (err) {
    next(err);
  }
}

export async function streamMessage(req, res, next) {
  try {
    const { content, provider } = req.body;
    if (!content?.trim()) {
      return res.status(400).json({ success: false, message: "Message content is required." });
    }

    const conversation = await Conversation.findById(req.params.convId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    await assertWorkspaceAccess(req.user._id, conversation.workspaceId);
    await assertDailyAiQuota(req.user._id);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const sendEvent = (event, data) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    await Message.create({
      conversationId: conversation._id,
      role: "USER",
      content: content.trim(),
    });

    const sources = await retrieveContext({
      question: content.trim(),
      workspaceId: conversation.workspaceId,
      documentIds: conversation.documentIds,
      userId: req.user._id,
    });

    const { systemPrompt, prompt } = buildRagPrompt(content.trim(), sources);
    const aiResult = await streamText({
      prompt,
      systemPrompt,
      provider,
      onToken: (delta) => sendEvent("chunk", { text: delta }),
    });

    sendEvent("sources", { sources });

    const assistantMsg = await Message.create({
      conversationId: conversation._id,
      role: "ASSISTANT",
      content: aiResult.text,
      provider: aiResult.provider,
      model: aiResult.model,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
      sources,
    });

    await logAiUsage({
      userId: req.user._id,
      workspaceId: conversation.workspaceId,
      operation: "CHAT",
      provider: aiResult.provider,
      model: aiResult.model,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
    });

    if (conversation.title === "New Conversation") {
      conversation.title = content.trim().slice(0, 60);
    }
    conversation.updatedAt = new Date();
    await conversation.save();

    sendEvent("done", {
      messageId: assistantMsg._id,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
      provider: aiResult.provider,
      model: aiResult.model,
    });
    res.end();
  } catch (err) {
    if (res.headersSent) {
      res.write(`event: error\ndata: ${JSON.stringify({ message: err.message })}\n\n`);
      return res.end();
    }
    next(err);
  }
}
