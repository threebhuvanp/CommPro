import type { RequestHandler } from "express";
import { pool } from "../db/pool";
import { asyncHandler } from "../http/asyncHandler";
import { HttpError } from "../http/errors";
import { userRowSchema, type UserRole } from "../schemas/auth";
import { verifyAccessToken } from "../utils/jwt";

function extractBearerToken(authorization: string | undefined): string | null {
  if (!authorization) {
    return null;
  }

  const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
  if (!match || !match[1]) {
    return null;
  }

  const token = match[1].trim();
  return token.length > 0 ? token : null;
}

export const requireAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    throw new HttpError(401, "Authentication required");
  }

  const payload = verifyAccessToken(token);

  const result = await pool.query(
    `SELECT id, full_name, email, phone, role, is_active,
            notify_booking_updates, notify_cancellation_updates, created_at
     FROM users
     WHERE id = $1`,
    [payload.userId],
  );

  if (result.rows.length === 0) {
    throw new HttpError(401, "Authentication required");
  }

  const parsedUser = userRowSchema.safeParse(result.rows[0]);
  if (!parsedUser.success) {
    console.error("User row failed validation", parsedUser.error.issues);
    throw new HttpError(500, "Internal server error");
  }

  if (!parsedUser.data.isActive) {
    throw new HttpError(403, "Account is inactive");
  }

  req.user = parsedUser.data;
  next();
});

export function requireRole(
  allowedRoles: readonly UserRole[],
  forbiddenMessage = "Forbidden",
): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(new HttpError(401, "Authentication required"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new HttpError(403, forbiddenMessage));
      return;
    }

    next();
  };
}

export const requireAdmin = requireRole(["admin"], "Admin access required");
