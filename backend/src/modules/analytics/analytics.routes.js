import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import * as ctrl from "./analytics.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/overview", ctrl.getOverview);
router.get("/usage", ctrl.getUsage);

export default router;
