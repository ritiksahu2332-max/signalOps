
import { createHash, randomBytes } from "node:crypto";

export const generateApiKey = (isProduction: boolean) => {
  // Different prefixes for development and production.
  const prefix = isProduction ? "sops_live_" : "sops_dev_";

  // Generate 32 bytes of cryptographically secure randomness.
  const secret = randomBytes(32).toString("base64url");

  // Complete API key.
  const rawKey = `${prefix}${secret}`;

  // Hash the API key before storing it in MongoDB.
  const keyHash = createHash("sha256")
    .update(rawKey)
    .digest("hex");

  return {
    rawKey,
    keyHash,
    prefix,
  };
};

export const hashApiKey = (rawKey: string): string => {
  return createHash("sha256")
    .update(rawKey)
    .digest("hex");
};
