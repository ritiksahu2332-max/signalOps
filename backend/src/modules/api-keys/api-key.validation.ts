import { z } from "zod";

export const createApiKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "API key name must contain at least 2 characters")
    .max(80, "API key name cannot exceed 80 characters"),

  expiresAt: z
    .string()
    .datetime({
      message: "Expiry date must be a valid ISO datetime",
    })
    .optional(),
});

export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
