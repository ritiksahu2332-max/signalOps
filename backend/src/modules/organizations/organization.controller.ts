
import type { Request, Response } from "express";
import { ZodError } from "zod";
import {
  createOrganization,
  getUserOrganizations,
  OrganizationError,
} from "./organization.service.js";

export const createOrganizationController = async (
  req: Request,
  res: Response,
) => {
  try {
    const organization = await createOrganization(
      res.locals.userId,
      req.body,
    );

    return res.status(201).json({
      success: true,
      message: "Organization created successfully",
      data: organization,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: error.flatten().fieldErrors,
      });
    }

    if (error instanceof OrganizationError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Create organization error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create organization",
    });
  }
};

export const listOrganizationsController = async (
  _req: Request,
  res: Response,
) => {
  try {
    const memberships = await getUserOrganizations(res.locals.userId);

    return res.status(200).json({
      success: true,
      data: memberships,
    });
  } catch (error) {
    console.error("List organizations error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve organizations",
    });
  }
};
