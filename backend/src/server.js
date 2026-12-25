import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import { checkQdrantConnection } from "./config/qdrant.js";
import { getMailStatus } from "./config/mail.js";
import { getAIStatus } from "./services/ai/ai.service.js";

async function startServer() {
  await connectDatabase();
  const qdrant = await checkQdrantConnection();
  const mail = getMailStatus();
  const ai = getAIStatus();

  console.log("[Qdrant] Status:", qdrant.connected ? "connected" : "not connected");
  console.log("[Mail] Configured:", mail.configured);
  console.log("[AI] Active provider:", ai.activeProvider);

  app.listen(env.port, () => {
    console.log(`[Server] NeuralDesk backend listening on http://localhost:${env.port}`);
  });
}

startServer();
