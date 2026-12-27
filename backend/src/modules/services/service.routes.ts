
import { Router } from "express";

import { authenticate } from "../../middleware/auth.middleware.js";

import {
  requireOrganizationRole,
} from "../../middleware/organization.middleware.js";

import {
  createServiceController,
  listServicesController,
} from "./service.controller.js";

const router = Router();

// All routes require authentication.
router.use(authenticate);

// CREATE SERVICE
router.post(
  "/organizations/:organizationId/applications/:applicationId/services",
  requireOrganizationRole("OWNER", "ADMIN"),
  createServiceController,
);

// GET ALL SERVICES
router.get(
  "/organizations/:organizationId/applications/:applicationId/services",
  requireOrganizationRole("OWNER", "ADMIN", "MEMBER", "VIEWER"),
  listServicesController,
);

export default router;
