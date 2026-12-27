
import type { Request, Response } from "express";
import { ZodError } from "zod";

import { createApiKeySchema } from "./api-key.validation.js";

import {
  ApiKeyError,
  createServiceApiKey,
  listServiceApiKeys,
} from "./api-key.service.js";

// CREATE API KEY
export const createApiKeyController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    // 1. Validate request body.
    const input = createApiKeySchema.parse(req.body);

    // 2. Generate API key.
    const result = await createServiceApiKey(
      res.locals.organizationId,
      req.params.applicationId,
      req.params.serviceId,
      res.locals.userId,
      input,
    );

    // 3. Return API key.
    res.status(201).json({
      success: true,
      message:
        "API key generated successfully. Copy it now; it will not be shown again.",
      data: result,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: error.issues,
      });
      return;
    }

    if (error instanceof ApiKeyError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Create API key error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// LIST API KEYS
export const listApiKeysController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    // 1. Fetch API keys.
    const apiKeys = await listServiceApiKeys(
      res.locals.organizationId,
      req.params.applicationId,
      req.params.serviceId,
    );

    // 2. Return API key metadata.
    res.status(200).json({
      success: true,
      results: apiKeys.length,
      data: apiKeys,
    });
  } catch (error) {
    if (error instanceof ApiKeyError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("List API keys error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
