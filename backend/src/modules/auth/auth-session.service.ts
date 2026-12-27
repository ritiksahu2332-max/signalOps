
import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { RefreshSessionModel } from "../../models/refresh-session.model.js";
import { UserModel } from "../../models/user.model.js";
import { generateAccessToken } from "../../utils/token.js";
import {
  generateRefreshToken,
  hashRefreshToken,
} from "../../utils/refresh-token.js";

const getExpiryDate = (): Date => {
  return new Date(
    Date.now() +
      env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  );
};

type SessionMetadata = {
  userAgent?: string;
  ipAddress?: string;
};

export class SessionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SessionError";
  }
}

export const createAuthSession = async (
  userId: string,
  metadata: SessionMetadata,
) => {
  const refreshToken = generateRefreshToken();

  const session = await RefreshSessionModel.create({
    userId,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: getExpiryDate(),
    userAgent: metadata.userAgent ?? null,
    ipAddress: metadata.ipAddress ?? null,
  });

  return {
    accessToken: generateAccessToken(userId),
    refreshToken,
    sessionId: session.id,
  };
};

export const rotateRefreshToken = async (
  rawToken: string,
  metadata: SessionMetadata,
) => {
  const tokenHash = hashRefreshToken(rawToken);

  const session = await RefreshSessionModel.findOne({
    tokenHash,
  }).select("+tokenHash");

  if (!session) {
    throw new SessionError("Invalid refresh token");
  }

  if (session.revokedAt) {
    await RefreshSessionModel.updateMany(
      { userId: session.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );

    throw new SessionError("Refresh token reuse detected");
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    session.revokedAt = new Date();
    await session.save();

    throw new SessionError("Refresh token expired");
  }

  const user = await UserModel.findById(session.userId);

  if (!user || user.status !== "ACTIVE") {
    throw new SessionError("Account is not active");
  }

  const consumed = await RefreshSessionModel.updateOne(
    {
      _id: session._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    { $set: { revokedAt: new Date() } },
  );

  if (consumed.modifiedCount !== 1) {
    await RefreshSessionModel.updateMany(
      { userId: session.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );

    throw new SessionError("Refresh token reuse detected");
  }

  const replacement = await createAuthSession(user.id, metadata);

  await RefreshSessionModel.updateOne(
    { _id: session._id },
    {
      $set: {
        replacedBySessionId: new mongoose.Types.ObjectId(
          replacement.sessionId,
        ),
      },
    },
  );

  return replacement;
};

export const revokeRefreshToken = async (rawToken: string) => {
  await RefreshSessionModel.updateOne(
    {
      tokenHash: hashRefreshToken(rawToken),
      revokedAt: null,
    },
    { $set: { revokedAt: new Date() } },
  );
};
