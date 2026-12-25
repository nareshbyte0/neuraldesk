import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireWorkspaceMember } from "../../middleware/workspace.middleware.js";
import * as ctrl from "./study-tools.controller.js";

const router = Router();

router.use(requireAuth);

router.post("/documents/:docId/summarize", ctrl.summarizeDocument);
router.post("/documents/:docId/generate-quiz", ctrl.generateQuiz);
router.get("/documents/:docId/quizzes", ctrl.listDocumentQuizzes);
router.post("/quizzes/:quizId/attempt", ctrl.submitQuizAttempt);
router.post("/documents/:docId/generate-flashcards", ctrl.generateFlashcards);
router.get("/documents/:docId/flashcards", ctrl.listDocumentFlashcards);
router.post("/workspaces/:id/compare-documents", requireWorkspaceMember(), ctrl.compareDocuments);

export default router;
