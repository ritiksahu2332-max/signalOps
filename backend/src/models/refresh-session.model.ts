
import mongoose, { Schema, type InferSchemaType } from "mongoose";

const refreshSessionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    revokedAt: {
      type: Date,
      default: null,
    },

    replacedBySessionId: {
      type: Schema.Types.ObjectId,
      ref: "RefreshSession",
      default: null,
    },

    userAgent: {
      type: String,
      default: null,
    },

    ipAddress: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// Automatically delete expired sessions.
refreshSessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 },
);

export type RefreshSession =
  InferSchemaType<typeof refreshSessionSchema>;

export const RefreshSessionModel =
  mongoose.models.RefreshSession ||
  mongoose.model("RefreshSession", refreshSessionSchema);
