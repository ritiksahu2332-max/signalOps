
import { ApplicationModel } from "../../models/application.model.js";
import { ServiceModel } from "../../models/service.model.js";
import type { CreateServiceInput } from "./service.validation.js";

export class ServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

export const createService = async (
  organizationId: string,
  applicationId: string,
  userId: string,
  input: CreateServiceInput,
) => {
  // Step 1: Verify application ownership.
  const application = await ApplicationModel.findOne({
    _id: applicationId,
    organizationId,
    status: "ACTIVE",
  });

  if (!application) {
    throw new ServiceError(
      "Application not found in this organization",
      404,
    );
  }

  // Step 2: Create service.
  try {
    return await ServiceModel.create({
      organizationId,
      applicationId,
      createdBy: userId,
      name: input.name,
      slug: input.slug,
      description: input.description ?? "",
    });
  } catch (error) {
    // Step 3: Handle duplicate slug.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new ServiceError(
        "A service with this slug already exists",
        409,
      );
    }

    throw error;
  }
};

export const listServices = async (
  organizationId: string,
  applicationId: string,
) => {
  // Verify application belongs to organization.
  const application = await ApplicationModel.findOne({
    _id: applicationId,
    organizationId,
  });

  if (!application) {
    throw new ServiceError(
      "Application not found",
      404,
    );
  }

  // Fetch services belonging to this application.
  return ServiceModel.find({
    organizationId,
    applicationId,
  }).sort({ createdAt: -1 });
};
