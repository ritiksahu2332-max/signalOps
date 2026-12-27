import { createHmac, randomBytes } from "node:crypto";
import { env } from "../config/env.js";

export const generateRefreshToken = (): string => {
  return randomBytes(48).toString("hex");
};

export const hashRefreshToken = (token: string): string => {
  return createHmac("sha256", env.REFRESH_TOKEN_SECRET)
    .update(token)
    .digest("hex");
};
