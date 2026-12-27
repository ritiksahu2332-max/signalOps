
import mongoose, {
  Schema,
  type InferSchemaType,
} from "mongoose";

const logSchema = new Schema(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },

    applicationId: {
      type: Schema.Types.ObjectId,
      ref: "Application",
      required: true,
      index: true,
    },

    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      index: true,
    },

    apiKeyId: {
      type: Schema.Types.ObjectId,
      ref: "ApiKey",
      required: true,
    },

    level: {
      type: String,
      enum: ["DEBUG", "INFO", "WARN", "ERROR", "FATAL"],
      required: true,
      index: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000,
    },

    timestamp: {
      type: Date,
      required: true,
      index: true,
    },

    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },

    environment: {
      type: String,
      enum: ["DEVELOPMENT", "STAGING", "PRODUCTION"],
      default: "DEVELOPMENT",
    },

    fingerprint: {
      type: String,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

logSchema.index({
  organizationId: 1,
  serviceId: 1,
  timestamp: -1,
});

logSchema.index({
  organizationId: 1,
  applicationId: 1,
  level: 1,
  timestamp: -1,
});

export type Log = InferSchemaType<typeof logSchema>;

export const LogModel =
  mongoose.models.Log ||
  mongoose.model("Log", logSchema);
