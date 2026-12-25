import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import * as ctrl from "./auth.controller.js";

const router = Router();

router.post("/register", ctrl.register);
router.post("/verify-otp", ctrl.verifyOtp);
router.post("/resend-otp", ctrl.resendOtp);
router.post("/login", ctrl.login);
router.post("/forgot-password", ctrl.forgotPassword);
router.post("/reset-password", ctrl.resetPassword);
router.get("/me", requireAuth, ctrl.getMe);
router.patch("/me", requireAuth, ctrl.updateMe);
router.patch("/password", requireAuth, ctrl.updatePassword);

export default router;
