
import { Router } from "express";

import { authenticate } from "../../middleware/auth.middleware.js";

import {
  requireOrganizationRole,
} from "../../middleware/organization.middleware.js";

import {
  createApiKeyController,
  listApiKeysController,
} from "./api-key.controller.js";

const router = Router();

// All API key management routes require authentication.
router.use(authenticate);

// CREATE API KEY
router.post(
  "/organizations/:organizationId/applications/:applicationId/services/:serviceId/api-keys",
  requireOrganizationRole("OWNER", "ADMIN"),
  createApiKeyController,
);

// LIST API KEYS
router.get(
  "/organizations/:organizationId/applications/:applicationId/services/:serviceId/api-keys",
  requireOrganizationRole("OWNER", "ADMIN", "MEMBER", "VIEWER"),
  listApiKeysController,
);

export default router;
