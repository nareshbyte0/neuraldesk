import fs from "fs";
import path from "path";
import dotenv from "dotenv";

const rootEnvPath = path.resolve(process.cwd(), "../.env");
dotenv.config({ path: fs.existsSync(rootEnvPath) ? rootEnvPath : undefined });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongodbUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  openaiApiKey: process.env.OPENAI_API_KEY || "",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  aiProvider: (process.env.AI_PROVIDER || "openai").toLowerCase(),
  openaiChatModel: process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini",
  openaiEmbeddingModel:
    process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small",
  geminiChatModel: process.env.GEMINI_CHAT_MODEL || "gemini-2.0-flash",
  qdrantUrl: process.env.QDRANT_URL || "http://localhost:6333",
  qdrantApiKey: process.env.QDRANT_API_KEY || "",
  qdrantCollection: process.env.QDRANT_COLLECTION || "neuraldesk_chunks",
  resendApiKey: process.env.RESEND_API_KEY || "",
  emailFrom: process.env.EMAIL_FROM || "NeuralDesk <onboarding@resend.dev>",
  maxFileSize: Number(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024,
  uploadDir: process.env.UPLOAD_DIR || "src/uploads",
  maxDocsPerWorkspace: Number(process.env.MAX_DOCS_PER_WORKSPACE) || 50,
  dailyAiRequestLimit: Number(process.env.DAILY_AI_REQUEST_LIMIT) || 100,
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
};
