import bcrypt from "bcryptjs";
import { Router } from "express";
import { pool } from "../db/pool";
import { asyncHandler } from "../http/asyncHandler";
import { HttpError } from "../http/errors";
import { requireAuth } from "../middleware/auth";
import {
  loginBodySchema,
  registerBodySchema,
  updateProfileBodySchema,
  userRowSchema,
} from "../schemas/auth";
import { signAccessToken } from "../utils/jwt";

const BCRYPT_SALT_ROUNDS = 12;

function isPgUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

export const authRouter = Router();

authRouter.post(
  "/register",
  asyncHandler(async (req, res) => {
    const input = registerBodySchema.parse(req.body);
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

    let result;
    try {
      result = await pool.query(
        `INSERT INTO users (full_name, email, password_hash, phone, role)
         VALUES ($1, $2, $3, $4, 'member')
         RETURNING id, full_name, email, phone, role, is_active,
                   notify_booking_updates, notify_cancellation_updates, created_at`,
        [input.fullName, input.email, passwordHash, input.phone],
      );
    } catch (error: unknown) {
      if (isPgUniqueViolation(error)) {
        throw new HttpError(409, "Email is already registered");
      }
      throw error;
    }

    const parsedUser = userRowSchema.safeParse(result.rows[0]);
    if (!parsedUser.success) {
      console.error("Registered user row failed validation", parsedUser.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    const user = parsedUser.data;
    const token = signAccessToken(user);

    res.status(201).json({ token, user });
  }),
);

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const input = loginBodySchema.parse(req.body);

    const result = await pool.query(
      `SELECT id, full_name, email, password_hash, phone, role, is_active,
              notify_booking_updates, notify_cancellation_updates, created_at
       FROM users
       WHERE LOWER(email) = LOWER($1)`,
      [input.email],
    );

    const row = result.rows[0] as { password_hash?: unknown } | undefined;
    if (!row || typeof row.password_hash !== "string") {
      throw new HttpError(401, "Invalid email or password");
    }

    const passwordMatches = await bcrypt.compare(input.password, row.password_hash);
    if (!passwordMatches) {
      throw new HttpError(401, "Invalid email or password");
    }

    const parsedUser = userRowSchema.safeParse(row);
    if (!parsedUser.success) {
      console.error("Login user row failed validation", parsedUser.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    const user = parsedUser.data;
    if (!user.isActive) {
      throw new HttpError(403, "Account is inactive");
    }

    const token = signAccessToken(user);

    res.json({ token, user });
  }),
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new HttpError(401, "Authentication required");
    }

    res.json({ user: req.user });
  }),
);

authRouter.patch(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new HttpError(401, "Authentication required");
    }

    const input = updateProfileBodySchema.parse(req.body);

    const nextFullName = input.fullName ?? req.user.fullName;
    const nextPhone = input.phone !== undefined ? input.phone : req.user.phone;
    const nextNotifyBooking =
      input.notifyBookingUpdates ?? req.user.notifyBookingUpdates;
    const nextNotifyCancellation =
      input.notifyCancellationUpdates ?? req.user.notifyCancellationUpdates;

    const result = await pool.query(
      `UPDATE users
       SET full_name = $1,
           phone = $2,
           notify_booking_updates = $3,
           notify_cancellation_updates = $4
       WHERE id = $5
       RETURNING id, full_name, email, phone, role, is_active,
                 notify_booking_updates, notify_cancellation_updates, created_at`,
      [
        nextFullName,
        nextPhone,
        nextNotifyBooking,
        nextNotifyCancellation,
        req.user.id,
      ],
    );

    const parsedUser = userRowSchema.safeParse(result.rows[0]);
    if (!parsedUser.success) {
      console.error("Updated user row failed validation", parsedUser.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    res.json({ user: parsedUser.data });
  }),
);
