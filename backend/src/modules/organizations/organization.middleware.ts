
import type { Request, Response, NextFunction } from "express";
import { MembershipModel } from "../models/membership.model.js";
import { OrganizationModel } from "../models/organization.model.js";

type OrganizationRole = "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";

export const requireOrganizationRole = (
  ...allowedRoles: OrganizationRole[]
) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { organizationId } = req.params;
      const userId = res.locals.userId;

      if (!organizationId) {
        return res.status(400).json({
          success: false,
          message: "Organization ID is required",
        });
      }

      if (!/^[a-f\d]{24}$/i.test(organizationId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid organization ID",
        });
      }

      const organization = await OrganizationModel.findOne({
        _id: organizationId,
        status: "ACTIVE",
      }).select("_id");

      if (!organization) {
        return res.status(404).json({
          success: false,
          message: "Organization not found",
        });
      }

      const membership = await MembershipModel.findOne({
        userId,
        organizationId,
        status: "ACTIVE",
      }).select("role");

      if (!membership) {
        return res.status(403).json({
          success: false,
          message: "You are not a member of this organization",
        });
      }

      if (!allowedRoles.includes(membership.role as OrganizationRole)) {
        return res.status(403).json({
          success: false,
          message: "Insufficient organization permissions",
        });
      }

      res.locals.organizationId = organizationId;
      res.locals.organizationRole = membership.role;

      return next();
    } catch (error) {
      console.error("Organization authorization error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to authorize organization access",
      });
    }
  };
};
