import mongoose from "mongoose";

const sourceSchema = new mongoose.Schema(
  {
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: "Document" },
    documentName: { type: String },
    chunkIndex: { type: Number },
    pageNumber: { type: Number, default: null },
    relevanceScore: { type: Number },
    snippet: { type: String },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    role: { type: String, enum: ["USER", "ASSISTANT", "SYSTEM"], required: true },
    content: { type: String, required: true },
    provider: { type: String, enum: ["openai", "gemini", null], default: null },
    model: { type: String, default: null },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    sources: { type: [sourceSchema], default: [] },
  },
  { timestamps: true }
);

messageSchema.index({ conversationId: 1, createdAt: 1 });

export const Message = mongoose.model("Message", messageSchema);
