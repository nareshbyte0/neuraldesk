import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    title: { type: String, default: "New Conversation", trim: true },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    documentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Document" }],
  },
  { timestamps: true }
);

conversationSchema.index({ userId: 1, workspaceId: 1, updatedAt: -1 });

export const Conversation = mongoose.model("Conversation", conversationSchema);
