import { Document } from "../../models/Document.model.js";
import { Quiz } from "../../models/Quiz.model.js";
import { Flashcard } from "../../models/Flashcard.model.js";
import { assertWorkspaceAccess } from "../../middleware/workspace.middleware.js";
import { extractTextFromDocument } from "../../services/document-processing.service.js";
import { generateText } from "../../services/ai/ai.service.js";
import { assertDailyAiQuota, logAiUsage } from "../../services/usage.service.js";

function extractJson(text) {
  const match = text.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

async function loadAuthorizedDocumentText(docId, userId) {
  const doc = await Document.findById(docId);
  if (!doc) {
    const err = new Error("Document not found.");
    err.statusCode = 404;
    throw err;
  }
  await assertWorkspaceAccess(userId, doc.workspaceId);
  const text = await extractTextFromDocument(doc);
  return { doc, text: text.slice(0, 18000) };
}

export async function summarizeDocument(req, res, next) {
  try {
    const { mode = "short", provider } = req.body;
    await assertDailyAiQuota(req.user._id);
    const { doc, text } = await loadAuthorizedDocumentText(req.params.docId, req.user._id);

    const instruction =
      mode === "takeaways"
        ? "Extract 5-7 concise, high-impact key takeaways as a bulleted list."
        : mode === "detailed"
        ? "Write a comprehensive, structured summary with section headings."
        : "Write a concise executive summary in 1-2 paragraphs.";

    const aiResult = await generateText({
      systemPrompt: "You summarize academic and technical documents accurately without inventing facts.",
      prompt: `${instruction}\n\nDocument (${doc.name}):\n${text}`,
      provider,
    });

    await logAiUsage({
      userId: req.user._id,
      workspaceId: doc.workspaceId,
      operation: "SUMMARY",
      provider: aiResult.provider,
      model: aiResult.model,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
    });

    res.status(200).json({ success: true, summary: aiResult.text, mode, documentName: doc.name });
  } catch (err) {
    next(err);
  }
}

export async function generateQuiz(req, res, next) {
  try {
    const { count = 5, difficulty = "MEDIUM", provider } = req.body;
    await assertDailyAiQuota(req.user._id);
    const { doc, text } = await loadAuthorizedDocumentText(req.params.docId, req.user._id);

    const aiResult = await generateText({
      systemPrompt:
        'Return ONLY valid JSON array of objects: [{"question":"...","options":["A","B","C","D"],"correctAnswer":"exact option string","explanation":"..."}]',
      prompt: `Generate ${Math.min(10, Number(count) || 5)} ${difficulty} multiple-choice questions strictly from this document (${doc.name}):\n${text}`,
      provider,
    });

    const parsed = extractJson(aiResult.text);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return res.status(502).json({ success: false, message: "AI failed to return valid quiz JSON." });
    }

    const quiz = await Quiz.create({
      title: `${doc.name} (${difficulty})`,
      documentId: doc._id,
      workspaceId: doc.workspaceId,
      userId: req.user._id,
      difficulty,
      questions: parsed,
    });

    await logAiUsage({
      userId: req.user._id,
      workspaceId: doc.workspaceId,
      operation: "QUIZ",
      provider: aiResult.provider,
      model: aiResult.model,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
    });

    res.status(201).json({ success: true, quiz });
  } catch (err) {
    next(err);
  }
}

export async function listDocumentQuizzes(req, res, next) {
  try {
    const doc = await Document.findById(req.params.docId).lean();
    if (!doc) return res.status(404).json({ success: false, message: "Document not found." });
    await assertWorkspaceAccess(req.user._id, doc.workspaceId);

    const quizzes = await Quiz.find({ documentId: doc._id }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, quizzes });
  } catch (err) {
    next(err);
  }
}

export async function submitQuizAttempt(req, res, next) {
  try {
    const { answers = [] } = req.body;
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: "Quiz not found." });
    await assertWorkspaceAccess(req.user._id, quiz.workspaceId);

    let score = 0;
    quiz.questions.forEach((q, idx) => {
      if (answers[idx] === q.correctAnswer) score += 1;
    });

    quiz.attempts.push({
      userId: req.user._id,
      score,
      totalQuestions: quiz.questions.length,
      answers,
    });
    await quiz.save();

    res.status(200).json({
      success: true,
      score,
      totalQuestions: quiz.questions.length,
      attempts: quiz.attempts,
    });
  } catch (err) {
    next(err);
  }
}

export async function generateFlashcards(req, res, next) {
  try {
    const { count = 8, provider } = req.body;
    await assertDailyAiQuota(req.user._id);
    const { doc, text } = await loadAuthorizedDocumentText(req.params.docId, req.user._id);

    const aiResult = await generateText({
      systemPrompt:
        'Return ONLY valid JSON array of objects: [{"question":"...","answer":"...","topic":"..."}]',
      prompt: `Generate ${Math.min(20, Number(count) || 8)} study flashcards strictly from this document (${doc.name}):\n${text}`,
      provider,
    });

    const parsed = extractJson(aiResult.text);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return res.status(502).json({ success: false, message: "AI failed to return valid flashcards JSON." });
    }

    const created = await Flashcard.insertMany(
      parsed.map((f) => ({
        documentId: doc._id,
        workspaceId: doc.workspaceId,
        userId: req.user._id,
        question: f.question,
        answer: f.answer,
        topic: f.topic || "",
      }))
    );

    await logAiUsage({
      userId: req.user._id,
      workspaceId: doc.workspaceId,
      operation: "FLASHCARD",
      provider: aiResult.provider,
      model: aiResult.model,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
    });

    res.status(201).json({ success: true, flashcards: created });
  } catch (err) {
    next(err);
  }
}

export async function listDocumentFlashcards(req, res, next) {
  try {
    const doc = await Document.findById(req.params.docId).lean();
    if (!doc) return res.status(404).json({ success: false, message: "Document not found." });
    await assertWorkspaceAccess(req.user._id, doc.workspaceId);

    const flashcards = await Flashcard.find({ documentId: doc._id }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, flashcards });
  } catch (err) {
    next(err);
  }
}

export async function compareDocuments(req, res, next) {
  try {
    const { documentIds = [], provider } = req.body;
    if (!Array.isArray(documentIds) || documentIds.length < 2) {
      return res.status(400).json({ success: false, message: "Select at least 2 documents to compare." });
    }

    await assertDailyAiQuota(req.user._id);

    const excerpts = [];
    for (const docId of documentIds.slice(0, 4)) {
      const { doc, text } = await loadAuthorizedDocumentText(docId, req.user._id);
      excerpts.push(`### ${doc.name}\n${text.slice(0, 6000)}`);
    }

    const aiResult = await generateText({
      systemPrompt:
        "Compare the provided documents across Research Objectives, Methodologies, Key Findings, Advantages, and Limitations using clean Markdown.",
      prompt: excerpts.join("\n\n"),
      provider,
    });

    await logAiUsage({
      userId: req.user._id,
      workspaceId: req.params.id,
      operation: "COMPARE",
      provider: aiResult.provider,
      model: aiResult.model,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
    });

    res.status(200).json({ success: true, comparison: aiResult.text });
  } catch (err) {
    next(err);
  }
}
