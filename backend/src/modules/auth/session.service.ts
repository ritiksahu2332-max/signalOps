import { createHmac, randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { RefreshSessionModel } from "../../models/refresh-session.model.js";
import { generateAccessToken } from "../../utils/token.js";

const COOKIE_NAME = "signalops_refresh";

const getTokenHash = (token: string): string => {
  return createHmac("sha256", env.REFRESH_TOKEN_SECRET)
    .update(token)
    .digest("hex");
};

const generateRefreshToken = (): string => {
  return randomBytes(64).toString("hex");
};

const getExpiryDate = (): Date => {
  return new Date(
    Date.now() + env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  );
};

export const refreshCookieName = COOKIE_NAME;

export const refreshCookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAME_SITE,
  path: "/api/v1/auth",
  maxAge: env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
} as const;

interface SessionMetadata {
  userAgent?: string;
  ipAddress?: string;
}

const createSession = async (userId: string, metadata: SessionMetadata) => {
  const refreshToken = generateRefreshToken();

  await RefreshSessionModel.create({
    userId,
    tokenHash: getTokenHash(refreshToken),
    expiresAt: getExpiryDate(),
    userAgent: metadata.userAgent ?? null,
    ipAddress: metadata.ipAddress ?? null,
  });

  return {
    refreshToken,
    accessToken: generateAccessToken(userId),
  };
};

export const createLoginSession = createSession;

export const rotateRefreshSession = async (
  refreshToken: string,
  metadata: SessionMetadata,
) => {
  const tokenHash = getTokenHash(refreshToken);

  const existingSession = await RefreshSessionModel.findOne({
    tokenHash,
  }).select("+tokenHash");

  if (!existingSession) {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  if (
    existingSession.revokedAt ||
    existingSession.expiresAt.getTime() <= Date.now()
  ) {
    if (existingSession.revokedAt) {
      // A revoked token was reused: revoke all sessions for this user.
      await RefreshSessionModel.updateMany(
        {
          userId: existingSession.userId,
          revokedAt: null,
        },
        {
          $set: { revokedAt: new Date() },
        },
      );
    }

    throw new Error("INVALID_REFRESH_TOKEN");
  }

  // Atomically revoke the old session so it cannot be refreshed twice.
  const revokedSession = await RefreshSessionModel.findOneAndUpdate(
    {
      _id: existingSession._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: { revokedAt: new Date() },
    },
    { new: true },
  );

  if (!revokedSession) {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  const newSession = await createSession(
    existingSession.userId.toString(),
    metadata,
  );

  revokedSession.replacedBySessionId = new mongoose.Types.ObjectId();
  // The replacement ID is assigned below after session creation.

  // Store the replacement session ID.
  const replacement = await RefreshSessionModel.findOne({
    tokenHash: getTokenHash(newSession.refreshToken),
  });

  if (replacement) {
    revokedSession.replacedBySessionId = replacement._id;
    await revokedSession.save();
  }

  return newSession;
};

export const revokeRefreshSession = async (refreshToken: string) => {
  await RefreshSessionModel.updateOne(
    {
      tokenHash: getTokenHash(refreshToken),
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    },
  );
};
