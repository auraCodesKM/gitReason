import mongoose from "mongoose";

const { Schema } = mongoose;

// Collection: uploads. A document a user attached to one of their analyses (ADR,
// design doc, diagram). The bytes are stored in MongoDB too (4 MB limit, under
// MongoDB's 16 MB per document): Vercel's servers have no permanent disk.
// ponytail: fine for a class project; move to file storage (e.g. Vercel Blob)
// if uploads start filling Atlas Free's 512 MB.
const uploadSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true }, // who may read/delete it
    analysis: { type: Schema.Types.ObjectId, ref: "Analysis", required: true }, // what it is attached to
    // The name the user's computer gave the file. Display only - it is never used to build a path.
    originalName: { type: String, required: true, maxlength: 255 },
    // The file itself. select:false keeps it out of every query that does not ask for it.
    data: { type: Buffer, required: true, select: false },
    // Decided by the server from the validated file content, not taken from the browser.
    mimeType: { type: String, required: true, enum: ["application/pdf", "image/png", "image/jpeg", "text/markdown", "text/plain"] },
    size: { type: Number, required: true, min: 1 }, // bytes
    sha256: { type: String, required: true }, // content fingerprint
    description: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

// List an analysis's documents newest first.
uploadSchema.index({ analysis: 1, createdAt: -1 });
// Look up a user's documents.
uploadSchema.index({ owner: 1 });

export const Upload = mongoose.model("Upload", uploadSchema);
