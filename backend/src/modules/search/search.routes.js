import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { semanticSearch } from "./search.controller.js";

const router = Router();

router.use(requireAuth);
router.post("/semantic", semanticSearch);

export default router;
