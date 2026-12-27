
import mongoose from "mongoose";

import { LogModel } from "../../models/log.model.js";
import type { LogEventInput } from "./log.validation.js";

export class LogServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "LogServiceError";
  }
}

interface IngestLogsOptions {
  organizationId: string;
  applicationId: string;
  serviceId: string;
  apiKeyId: string;
  logs: LogEventInput[];
}

export const ingestLogs = async ({
  organizationId,
  applicationId,
  serviceId,
  apiKeyId,
  logs,
}: IngestLogsOptions) => {
  if (
    !mongoose.isValidObjectId(organizationId) ||
    !mongoose.isValidObjectId(applicationId) ||
    !mongoose.isValidObjectId(serviceId) ||
    !mongoose.isValidObjectId(apiKeyId)
  ) {
    throw new LogServiceError(
      "Invalid authenticated resource identifiers",
      400,
    );
  }

  if (logs.length === 0 || logs.length > 100) {
    throw new LogServiceError(
      "Log batch must contain between 1 and 100 logs",
      400,
    );
  }

  const documents = logs.map((log) => ({
    organizationId,
    applicationId,
    serviceId,
    apiKeyId,

    level: log.level,
    message: log.message,
    timestamp: log.timestamp,

    metadata: log.metadata ?? {},
    environment: log.environment ?? "DEVELOPMENT",

    fingerprint: null,
  }));

  try {
    const insertedLogs = await LogModel.insertMany(
      documents,
      {
        ordered: true,
      },
    );

    return {
      accepted: insertedLogs.length,
      logs: insertedLogs.map((log) => ({
        id: log.id,
        level: log.level,
        message: log.message,
        timestamp: log.timestamp,
      })),
    };
  } catch (error) {
    console.error("Log ingestion database error:", error);

    throw new LogServiceError(
      "Unable to store logs",
      500,
    );
  }
};
