import mongoose from "mongoose";

const usageLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", default: null },
    operation: {
      type: String,
      enum: ["EMBEDDING", "CHAT", "SUMMARY", "QUIZ", "FLASHCARD", "COMPARE"],
      required: true,
    },
    provider: { type: String, enum: ["openai", "gemini"], required: true },
    model: { type: String, required: true },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    estimatedCost: { type: Number, default: 0 },
  },
  { timestamps: true }
);

usageLogSchema.index({ userId: 1, createdAt: -1 });

export const UsageLog = mongoose.model("UsageLog", usageLogSchema);
