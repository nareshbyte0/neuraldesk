import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { getDatabaseStatus } from "./config/database.js";
import { checkQdrantConnection } from "./config/qdrant.js";
import { getMailStatus } from "./config/mail.js";
import { getAIStatus } from "./services/ai/ai.service.js";
import { getStorageStatus } from "./services/file.service.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";

import authRoutes from "./modules/auth/auth.routes.js";
import workspaceRoutes from "./modules/workspace/workspace.routes.js";
import documentRoutes from "./modules/document/document.routes.js";
import chatRoutes from "./modules/chat/chat.routes.js";
import searchRoutes from "./modules/search/search.routes.js";
import studyToolsRoutes from "./modules/study-tools/study-tools.routes.js";
import analyticsRoutes from "./modules/analytics/analytics.routes.js";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get("/api/v1/health", async (req, res) => {
  const qdrant = await checkQdrantConnection();

  res.status(200).json({
    success: true,
    service: "NeuralDesk API",
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    connections: {
      mongodb: getDatabaseStatus(),
      qdrant,
      mail: getMailStatus(),
      storage: getStorageStatus(),
      ai: getAIStatus(),
    },
  });
});

app.use("/api/v1", (req, res, next) => {
  if (req.path === "/health") return next();
  if (getDatabaseStatus() !== "connected") {
    return res.status(503).json({
      success: false,
      message: "MongoDB is not connected. Create backend/.env with MONGODB_URI and JWT_SECRET.",
    });
  }
  next();
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/workspaces", workspaceRoutes);
app.use("/api/v1", documentRoutes);
app.use("/api/v1", chatRoutes);
app.use("/api/v1/search", searchRoutes);
app.use("/api/v1", studyToolsRoutes);
app.use("/api/v1/analytics", analyticsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
