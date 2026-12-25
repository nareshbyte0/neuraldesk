import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { getDatabaseStatus } from "./config/database.js";
import { checkQdrantConnection } from "./config/qdrant.js";
import { getMailStatus } from "./config/mail.js";
import { getAIStatus } from "./services/ai/ai.service.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";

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
    max: 200,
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
      ai: getAIStatus(),
    },
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
