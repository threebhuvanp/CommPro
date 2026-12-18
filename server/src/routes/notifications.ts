import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool";
import { asyncHandler } from "../http/asyncHandler";
import { HttpError } from "../http/errors";
import { requireAuth } from "../middleware/auth";

const idParamSchema = z
  .object({
    id: z.preprocess((v) => {
      if (typeof v === "string" && /^\d+$/.test(v)) return Number(v);
      return v;
    }, z.number().int().positive()),
  })
  .strict();

const notificationRowSchema = z
  .object({
    id: z.preprocess((v) => (typeof v === "string" ? Number(v) : v), z.number().int().positive()),
    user_id: z.preprocess((v) => (typeof v === "string" ? Number(v) : v), z.number().int().positive()),
    booking_id: z.preprocess(
      (v) => (v === null ? null : typeof v === "string" ? Number(v) : v),
      z.number().int().positive().nullable(),
    ),
    title: z.string(),
    message: z.string(),
    type: z.string(),
    is_read: z.boolean(),
    created_at: z.preprocess(
      (v) => (v instanceof Date ? v.toISOString() : v),
      z.iso.datetime(),
    ),
  })
  .transform((row) => ({
    id: row.id,
    userId: row.user_id,
    bookingId: row.booking_id,
    title: row.title,
    message: row.message,
    type: row.type,
    isRead: row.is_read,
    createdAt: row.created_at,
  }));

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

notificationsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;

    const result = await pool.query(
      `SELECT id, user_id, booking_id, title, message, type, is_read, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT 30`,
      [userId],
    );

    const parsed = z.array(notificationRowSchema).safeParse(result.rows);
    if (!parsed.success) {
      console.error("Notifications failed validation", parsed.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    const unreadCount = parsed.data.filter((n) => !n.isRead).length;
    res.json({ notifications: parsed.data, unreadCount });
  }),
);

notificationsRouter.patch(
  "/:id/read",
  asyncHandler(async (req, res) => {
    const params = idParamSchema.parse(req.params);
    const userId = req.user!.id;

    const result = await pool.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING id, user_id, booking_id, title, message, type, is_read, created_at`,
      [params.id, userId],
    );

    if (result.rows.length === 0) {
      throw new HttpError(404, "Notification not found");
    }

    const parsed = notificationRowSchema.parse(result.rows[0]);
    res.json({ notification: parsed });
  }),
);

notificationsRouter.post(
  "/read-all",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;

    await pool.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = $1 AND is_read = FALSE`,
      [userId],
    );

    res.json({ success: true });
  }),
);
