import mongoose, { Schema, type InferSchemaType } from "mongoose";

const membershipSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },

    role: {
      type: String,
      enum: ["OWNER", "ADMIN", "MEMBER"],
      default: "MEMBER",
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INVITED", "SUSPENDED"],
      default: "ACTIVE",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// Prevent the same user from joining the same organization twice.
membershipSchema.index({ userId: 1, organizationId: 1 }, { unique: true });

export type Membership = InferSchemaType<typeof membershipSchema>;

export const MembershipModel =
  mongoose.models.Membership || mongoose.model("Membership", membershipSchema);
