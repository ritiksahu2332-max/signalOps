
import type { Request, Response } from "express";
import { ZodError } from "zod";
import { UserModel } from "../../models/user.model.js";
import { env } from "../../config/env.js";
import {
  AuthError,
  registerUser,
  loginUser,
} from "./auth.service.js";
import {
  SessionError,
  rotateRefreshToken,
  revokeRefreshToken,
} from "./auth-session.service.js";
import {
  registerSchema,
  loginSchema,
} from "./auth.validation.js";

const cookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAME_SITE,
  path: "/api/v1/auth",
};

const setRefreshCookie = (res: Response, token: string) => {
  res.cookie("refreshToken", token, {
    ...cookieOptions,
    maxAge: env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  });
};

const clearRefreshCookie = (res: Response) => {
  res.clearCookie("refreshToken", cookieOptions);
};

const getMetadata = (req: Request) => ({
  userAgent: req.get("user-agent"),
  ipAddress: req.ip,
});

export const register = async (req: Request, res: Response) => {
  try {
    const input = registerSchema.parse(req.body);
    const result = await registerUser(input, getMetadata(req));

    setRefreshCookie(res, result.refreshToken);

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: error.flatten().fieldErrors,
      });
    }

    if (error instanceof AuthError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to register user",
    });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await loginUser(input, getMetadata(req));

    setRefreshCookie(res, result.refreshToken);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: error.flatten().fieldErrors,
      });
    }

    if (error instanceof AuthError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to login",
    });
  }
};

export const refresh = async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.refreshToken;

    if (!token || typeof token !== "string") {
      return res.status(401).json({
        success: false,
        message: "Refresh token is required",
      });
    }

    const result = await rotateRefreshToken(token, getMetadata(req));

    setRefreshCookie(res, result.refreshToken);

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      data: {
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    clearRefreshCookie(res);

    if (error instanceof SessionError) {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Refresh error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to refresh token",
    });
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.refreshToken;

    if (typeof token === "string") {
      await revokeRefreshToken(token);
    }

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to logout",
    });
  }
};

export const currentUser = async (_req: Request, res: Response) => {
  try {
    const user = await UserModel.findById(res.locals.userId);

    if (!user || user.status !== "ACTIVE") {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve user",
    });
  }
};
