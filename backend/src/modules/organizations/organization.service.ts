
import mongoose from "mongoose";
import { OrganizationModel } from "../../models/organization.model.js";
import { MembershipModel } from "../../models/membership.model.js";
import type { CreateOrganizationInput } from "./organization.validation.js";

export class OrganizationError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "OrganizationError";
  }
}

export const createOrganization = async (
  userId: string,
  input: CreateOrganizationInput,
) => {
  const existingOrganization = await OrganizationModel.findOne({
    slug: input.slug,
  });

  if (existingOrganization) {
    throw new OrganizationError(
      "Organization slug is already taken",
      409,
    );
  }

  const mongoSession = await mongoose.startSession();

  try {
    let organizationId = "";

    await mongoSession.withTransaction(async () => {
      const [organization] = await OrganizationModel.create(
        [
          {
            name: input.name,
            slug: input.slug,
            createdBy: userId,
          },
        ],
        { session: mongoSession },
      );

      await MembershipModel.create(
        [
          {
            userId,
            organizationId: organization._id,
            role: "OWNER",
            status: "ACTIVE",
          },
        ],
        { session: mongoSession },
      );

      organizationId = organization.id;
    });

    return OrganizationModel.findById(organizationId);
  } catch (error) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      throw new OrganizationError(
        "Organization slug is already taken",
        409,
      );
    }

    throw error;
  } finally {
    await mongoSession.endSession();
  }
};

export const getUserOrganizations = async (userId: string) => {
  const memberships = await MembershipModel.find({
    userId,
    status: "ACTIVE",
  })
    .populate("organizationId")
    .sort({ createdAt: -1 });

  return memberships;
};
