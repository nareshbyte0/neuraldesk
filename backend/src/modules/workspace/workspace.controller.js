import { Workspace } from "../../models/Workspace.model.js";
import { WorkspaceMember } from "../../models/WorkspaceMember.model.js";
import { Collection } from "../../models/Collection.model.js";
import { Document } from "../../models/Document.model.js";
import { Conversation } from "../../models/Conversation.model.js";
import { Message } from "../../models/Message.model.js";
import { deleteStoredFile } from "../../services/file.service.js";
import { deleteChunkVectors } from "../../services/vector.service.js";

export async function createWorkspace(req, res, next) {
  try {
    const { name, description = "" } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: "Workspace name is required." });
    }

    const workspace = await Workspace.create({
      name: name.trim(),
      description: description.trim(),
      ownerId: req.user._id,
    });

    await WorkspaceMember.create({
      workspaceId: workspace._id,
      userId: req.user._id,
      role: "OWNER",
    });

    res.status(201).json({ success: true, workspace });
  } catch (err) {
    next(err);
  }
}

export async function listWorkspaces(req, res, next) {
  try {
    const memberships = await WorkspaceMember.find({ userId: req.user._id }).lean();
    const workspaceIds = memberships.map((m) => m.workspaceId);
    const workspaces = await Workspace.find({ _id: { $in: workspaceIds } })
      .sort({ updatedAt: -1 })
      .lean();

    const enriched = await Promise.all(
      workspaces.map(async (ws) => {
        const [docCount, collectionCount] = await Promise.all([
          Document.countDocuments({ workspaceId: ws._id }),
          Collection.countDocuments({ workspaceId: ws._id }),
        ]);
        return { ...ws, docCount, collectionCount };
      })
    );

    res.status(200).json({ success: true, workspaces: enriched });
  } catch (err) {
    next(err);
  }
}

export async function getWorkspace(req, res, next) {
  try {
    const workspace = await Workspace.findById(req.params.id).lean();
    if (!workspace) {
      return res.status(404).json({ success: false, message: "Workspace not found." });
    }

    const [docCount, collectionCount, conversationCount, collections, members] = await Promise.all([
      Document.countDocuments({ workspaceId: workspace._id }),
      Collection.countDocuments({ workspaceId: workspace._id }),
      Conversation.countDocuments({ workspaceId: workspace._id }),
      Collection.find({ workspaceId: workspace._id }).lean(),
      WorkspaceMember.find({ workspaceId: workspace._id }).populate("userId", "name email role").lean(),
    ]);

    res.status(200).json({
      success: true,
      workspace: { ...workspace, docCount, collectionCount, conversationCount },
      collections,
      members,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateWorkspace(req, res, next) {
  try {
    const { name, description } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name.trim();
    if (description !== undefined) updates.description = description.trim();

    const workspace = await Workspace.findByIdAndUpdate(req.params.id, updates, { new: true });
    res.status(200).json({ success: true, workspace });
  } catch (err) {
    next(err);
  }
}

export async function deleteWorkspace(req, res, next) {
  try {
    const workspaceId = req.params.id;
    const docs = await Document.find({ workspaceId }).lean();

    for (const doc of docs) {
      await deleteChunkVectors(doc.qdrantPointIds);
      await deleteStoredFile(doc.storagePath);
    }

    const conversations = await Conversation.find({ workspaceId }).select("_id").lean();
    const convIds = conversations.map((c) => c._id);

    await Promise.all([
      Message.deleteMany({ conversationId: { $in: convIds } }),
      Conversation.deleteMany({ workspaceId }),
      Document.deleteMany({ workspaceId }),
      Collection.deleteMany({ workspaceId }),
      WorkspaceMember.deleteMany({ workspaceId }),
      Workspace.findByIdAndDelete(workspaceId),
    ]);

    res.status(200).json({ success: true, message: "Workspace deleted." });
  } catch (err) {
    next(err);
  }
}

export async function createCollection(req, res, next) {
  try {
    const { name, description = "" } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: "Collection name is required." });
    }
    const collection = await Collection.create({
      name: name.trim(),
      description: description.trim(),
      workspaceId: req.params.id,
    });
    res.status(201).json({ success: true, collection });
  } catch (err) {
    next(err);
  }
}

export async function listCollections(req, res, next) {
  try {
    const collections = await Collection.find({ workspaceId: req.params.id }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, collections });
  } catch (err) {
    next(err);
  }
}

export async function deleteCollection(req, res, next) {
  try {
    const collection = await Collection.findById(req.params.collectionId);
    if (!collection) {
      return res.status(404).json({ success: false, message: "Collection not found." });
    }
    await Document.updateMany({ collectionId: collection._id }, { collectionId: null });
    await collection.deleteOne();
    res.status(200).json({ success: true, message: "Collection deleted." });
  } catch (err) {
    next(err);
  }
}
