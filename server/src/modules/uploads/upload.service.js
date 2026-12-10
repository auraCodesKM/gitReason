// Uploaded documents, stored in MongoDB.
//
// Called by: upload.controller.js, upload.middleware.js (quota),
// analysis.service.js (cascade delete).
// MongoDB: uploads collection (Upload model).
//
// AUTHORIZATION RULE: reads and deletes filter on BOTH _id and owner, so
// another user's upload behaves exactly like one that does not exist.
// Creation is only reached after requireOwnedAnalysis has checked the analysis.
import crypto from "node:crypto";
import { Upload } from "./upload.model.js";

export const MAX_UPLOADS_PER_ANALYSIS = 20; // bounds database use and the size of one list response

// API shape: everything except the file bytes.
function toUpload(doc) {
  return {
    id: doc._id.toString(),
    analysisId: doc.analysis.toString(),
    originalName: doc.originalName,
    mimeType: doc.mimeType,
    size: doc.size,
    sha256: doc.sha256,
    description: doc.description ?? null,
    createdAt: new Date(doc.createdAt).getTime(),
  };
}

export const uploadService = {
  async countForAnalysis(analysisId) {
    return Upload.countDocuments({ analysis: analysisId });
  },

  /**
   * @param {{ ownerId: string, analysisId: string, originalName: string, buffer: Buffer, mimeType: string, description?: string }} input
   *   everything except description comes from requireAuth / the route / receiveDocument - never from the client directly
   * @returns {Promise<object>} the saved upload (API shape)
   * @throws mongoose ValidationError (e.g. description > 500 chars)
   */
  async create({ ownerId, analysisId, originalName, buffer, mimeType, description }) {
    const doc = await Upload.create({
      owner: ownerId,
      analysis: analysisId,
      originalName,
      data: buffer,
      mimeType,
      size: buffer.length,
      sha256: crypto.createHash("sha256").update(buffer).digest("hex"),
      description,
    });
    return toUpload(doc);
  },

  /** The analysis's documents that belong to this owner, newest first. */
  async listForAnalysis(analysisId, ownerId) {
    const docs = await Upload.find({ analysis: analysisId, owner: ownerId }).sort({ createdAt: -1 }).lean();
    return docs.map(toUpload);
  },

  /** @returns {Promise<object|null>} the upload plus its bytes (`data`), or null if missing/not owned */
  async findOwned(id, ownerId) {
    const doc = await Upload.findOne({ _id: id, owner: ownerId }).select("+data");
    return doc ? { ...toUpload(doc), data: doc.data } : null;
  },

  /** @returns {Promise<boolean>} false if not found/not owned */
  async deleteOwned(id, ownerId) {
    const { deletedCount } = await Upload.deleteOne({ _id: id, owner: ownerId });
    return deletedCount === 1;
  },

  /** Cascade used when an analysis is deleted. */
  async deleteAllForAnalysis(analysisId) {
    await Upload.deleteMany({ analysis: analysisId });
  },
};
