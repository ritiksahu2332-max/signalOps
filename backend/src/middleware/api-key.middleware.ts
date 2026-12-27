
import type { RequestHandler } from "express";

import { ApiKeyModel } from "../models/api-key.model.js";
import { ApplicationModel } from "../models/application.model.js";
import { OrganizationModel } from "../models/organization.model.js";
import { ServiceModel } from "../models/service.model.js";
import { hashApiKey } from "../utils/api-key.js";

const API_KEY_PATTERN = /^sops_(?:dev|live)_[A-Za-z0-9_-]{43}$/;

export const authenticateApiKey: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const rawKey = req.header("x-api-key");

    if (!rawKey || !API_KEY_PATTERN.test(rawKey)) {
      res.status(401).json({
        success: false,
        message: "Invalid or missing API key",
      });
      return;
    }

    const keyHash = hashApiKey(rawKey);

    const apiKey = await ApiKeyModel.findOne({
      keyHash,
      revokedAt: null,
      $or: [
        { expiresAt: null },
        { expiresAt: { $gt: new Date() } },
      ],
    }).select("+keyHash");

    if (!apiKey) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired API key",
      });
      return;
    }

    if (!apiKey.scopes.includes("logs:write")) {
      res.status(403).json({
        success: false,
        message: "API key does not have permission to write logs",
      });
      return;
    }

    const [organization, application, service] = await Promise.all([
      OrganizationModel.findOne({
        _id: apiKey.organizationId,
        status: "ACTIVE",
      }).select("_id"),

      ApplicationModel.findOne({
        _id: apiKey.applicationId,
        organizationId: apiKey.organizationId,
        status: "ACTIVE",
      }).select("_id"),

      ServiceModel.findOne({
        _id: apiKey.serviceId,
        applicationId: apiKey.applicationId,
        organizationId: apiKey.organizationId,
        status: "ACTIVE",
      }).select("_id"),
    ]);

    if (!organization || !application || !service) {
      res.status(403).json({
        success: false,
        message: "Organization, application, or service is inactive",
      });
      return;
    }

    await ApiKeyModel.updateOne(
      { _id: apiKey._id },
      { $set: { lastUsedAt: new Date() } },
    );

    res.locals.apiKeyId = apiKey._id.toString();
    res.locals.organizationId = apiKey.organizationId.toString();
    res.locals.applicationId = apiKey.applicationId.toString();
    res.locals.serviceId = apiKey.serviceId.toString();
    res.locals.apiKeyScopes = apiKey.scopes;

    next();
  } catch (error) {
    console.error("API key authentication error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
