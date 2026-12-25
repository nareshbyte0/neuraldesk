import dns from "dns";
import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase() {
  if (!env.mongodbUri) {
    console.warn("[Database] MONGODB_URI is not set. Skipping MongoDB connection.");
    return { connected: false, reason: "MONGODB_URI not configured" };
  }

  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
    await mongoose.connect(env.mongodbUri);
    console.log("[Database] Connected to MongoDB.");
    return { connected: true };
  } catch (error) {
    console.error("[Database] MongoDB connection failed:", error.message);
    return { connected: false, reason: error.message };
  }
}

export function getDatabaseStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] || "unknown";
}
