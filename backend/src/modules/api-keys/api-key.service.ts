
import { env } from "../../config/env.js";

import { ApiKeyModel } from "../../models/api-key.model.js";
import { ApplicationModel } from "../../models/application.model.js";
import { ServiceModel } from "../../models/service.model.js";

import { generateApiKey } from "../../utils/api-key.js";

import type { CreateApiKeyInput } from "./api-key.validation.js";

export class ApiKeyError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "ApiKeyError";
  }
}

// CREATE SERVICE API KEY
export const createServiceApiKey = async (
  organizationId: string,
  applicationId: string,
  serviceId: string,
  userId: string,
  input: CreateApiKeyInput,
) => {
  // 1. Verify application.
  const application = await ApplicationModel.findOne({
    _id: applicationId,
    organizationId,
    status: "ACTIVE",
  });

  if (!application) {
    throw new ApiKeyError("Application not found", 404);
  }

  // 2. Verify service.
  const service = await ServiceModel.findOne({
    _id: serviceId,
    applicationId,
    organizationId,
    status: "ACTIVE",
  });

  if (!service) {
    throw new ApiKeyError("Service not found", 404);
  }

  // 3. Validate expiry date.
  let expiresAt: Date | null = null;

  if (input.expiresAt) {
    expiresAt = new Date(input.expiresAt);

    if (expiresAt.getTime() <= Date.now()) {
      throw new ApiKeyError(
        "Expiry date must be in the future",
        400,
      );
    }
  }

  // 4. Generate secure API key.
  const { rawKey, keyHash, prefix } = generateApiKey(
    env.NODE_ENV === "production",
  );

  // 5. Store API key hash in MongoDB.
  const apiKey = await ApiKeyModel.create({
    organizationId,
    applicationId,
    serviceId,
    createdBy: userId,
    name: input.name,
    prefix,
    keyHash,
    scopes: ["logs:write"],
    expiresAt,
  });

  // 6. Return original key only once.
  return {
    id: apiKey.id,
    name: apiKey.name,
    prefix: apiKey.prefix,
    scopes: apiKey.scopes,
    expiresAt: apiKey.expiresAt,
    createdAt: apiKey.createdAt,
    apiKey: rawKey,
  };
};

// LIST SERVICE API KEYS
export const listServiceApiKeys = async (
  organizationId: string,
  applicationId: string,
  serviceId: string,
) => {
  // Verify service belongs to this application and organization.
  const service = await ServiceModel.findOne({
    _id: serviceId,
    applicationId,
    organizationId,
  });

  if (!service) {
    throw new ApiKeyError("Service not found", 404);
  }

  // Fetch API key metadata without exposing hashes.
  return ApiKeyModel.find({
    organizationId,
    applicationId,
    serviceId,
  })
    .select("-keyHash")
    .sort({ createdAt: -1 });
};
