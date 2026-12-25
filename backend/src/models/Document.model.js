import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    fileType: { type: String, enum: ["PDF", "DOCX", "TXT", "MD"], required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    storagePath: { type: String, required: true },
    status: {
      type: String,
      enum: ["UPLOADED", "PROCESSING", "COMPLETED", "FAILED"],
      default: "UPLOADED",
    },
    errorMessage: { type: String, default: null },
    chunkCount: { type: Number, default: 0 },
    qdrantPointIds: { type: [String], default: [] },
    workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true },
    collectionId: { type: mongoose.Schema.Types.ObjectId, ref: "Collection", default: null },
    uploadedById: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

documentSchema.index({ workspaceId: 1, status: 1 });
documentSchema.index({ uploadedById: 1 });

export const Document = mongoose.model("Document", documentSchema);
