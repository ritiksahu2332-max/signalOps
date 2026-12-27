
import mongoose, {
  Schema,
  type InferSchemaType,
} from "mongoose";

const apiKeySchema = new Schema(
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

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    prefix: {
      type: String,
      required: true,
      index: true,
    },

    keyHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },

    scopes: {
      type: [String],
      enum: ["logs:write"],
      default: ["logs:write"],
    },

    lastUsedAt: {
      type: Date,
      default: null,
    },

    expiresAt: {
      type: Date,
      default: null,
    },

    revokedAt: {
      type: Date,
      default: null,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

apiKeySchema.index({
  organizationId: 1,
  applicationId: 1,
  serviceId: 1,
});

export type ApiKey = InferSchemaType<typeof apiKeySchema>;

export const ApiKeyModel =
  mongoose.models.ApiKey ||
  mongoose.model("ApiKey", apiKeySchema);
