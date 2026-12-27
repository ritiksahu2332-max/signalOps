
import type { Request, Response } from "express";
import { ZodError } from "zod";

import { createServiceSchema } from "./service.validation.js";

import {
  createService,
  listServices,
  ServiceError,
} from "./service.service.js";

// CREATE SERVICE
export const createServiceController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    // 1. Validate request body.
    const input = createServiceSchema.parse(req.body);

    // 2. Create service.
    const service = await createService(
      res.locals.organizationId,
      req.params.applicationId,
      res.locals.userId,
      input,
    );

    // 3. Send response.
    res.status(201).json({
      success: true,
      message: "Service created successfully",
      data: service,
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

    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Create service error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// GET ALL SERVICES
export const listServicesController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    // Fetch services.
    const services = await listServices(
      res.locals.organizationId,
      req.params.applicationId,
    );

    res.status(200).json({
      success: true,
      results: services.length,
      data: services,
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("List services error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
