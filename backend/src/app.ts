
import express from "express";
import cookieParser from "cookie-parser";

import authRoutes from "./modules/auth/auth.routes.js";
import serviceRoutes from "./modules/services/service.routes.js";
import apiKeyRoutes from "./modules/api-keys/api-key.routes.js";

const app = express();

app.use(express.json());
app.use(cookieParser());
import { ApplicationModel } from "../../models/application.model.js";

import { MembershipModel } from "../../models/membership.model.js";
import { OrganizationModel } from "../../models/organization.model.js";

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/services", serviceRoutes);
app.use("/api/v1/api-keys", apiKeyRoutes);

export default app;
