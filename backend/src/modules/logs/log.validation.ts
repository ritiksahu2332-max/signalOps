
import { z } from "zod";

const logLevelSchema = z
  .string()
  .trim()
  .toUpperCase()
  .pipe(z.enum(["DEBUG", "INFO", "WARN", "ERROR", "FATAL"]));

const logEnvironmentSchema = z.enum([
  "DEVELOPMENT",
  "STAGING",
  "PRODUCTION",
]);

export const logEventSchema = z.object({
  level: logLevelSchema,

  message: z
    .string()
    .trim()
    .min(1, "Log message cannot be empty")
    .max(10000, "Log message cannot exceed 10000 characters"),

  timestamp: z
    .string()
    .datetime({ offset: true })
    .optional()
    .transform((value) => (value ? new Date(value) : new Date())),

  metadata: z
    .record(z.string(), z.unknown())
    .optional()
    .default({}),

  environment: logEnvironmentSchema.optional(),
});

export const ingestLogsSchema = z.object({
  logs: z
    .array(logEventSchema)
    .min(1, "At least one log is required")
    .max(100, "Maximum 100 logs are allowed per request"),
});

export type LogEventInput = z.infer<typeof logEventSchema>;

export type IngestLogsInput = z.infer<typeof ingestLogsSchema>;
