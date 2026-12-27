
import mongoose, {
  Schema,
  type InferSchemaType,
} from "mongoose";

const serviceSchema = new Schema(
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

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    description: {
      type: String,
      default: "",
      maxlength: 500,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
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

serviceSchema.index(
  {
    organizationId: 1,
    applicationId: 1,
    slug: 1,
  },
  { unique: true },
);

export type Service = InferSchemaType<typeof serviceSchema>;

export const ServiceModel =
  mongoose.models.Service ||
  mongoose.model("Service", serviceSchema);
