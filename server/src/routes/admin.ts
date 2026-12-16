import { Router } from "express";
import type { PoolClient } from "pg";
import { z } from "zod";
import { pool } from "../db/pool";
import { asyncHandler } from "../http/asyncHandler";
import { HttpError } from "../http/errors";
import { requireAdmin, requireAuth } from "../middleware/auth";
import {
  adminBlocksQuerySchema,
  adminBookingsQuerySchema,
  blockRowSchema,
  bookingRowSchema,
  createBlockBodySchema,
  reviewBookingBodySchema,
  reviewBookingParamsSchema,
} from "../schemas/booking";
import { hasOverlappingMaintenanceBlock } from "../services/availability";

function isPgExclusionViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23P01"
  );
}

async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Ignore rollback errors after a failed statement
    }
    throw error;
  } finally {
    client.release();
  }
}

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get(
  "/bookings",
  asyncHandler(async (req, res) => {
    const query = adminBookingsQuerySchema.parse(req.query);

    const result = await pool.query(
      `SELECT
         b.id, b.user_id, b.hall_id,
         h.name AS hall_name,
         h.location AS hall_location,
         u.full_name AS member_name,
         u.email AS member_email,
         b.event_name, b.event_description,
         TO_CHAR(b.booking_date, 'YYYY-MM-DD') AS booking_date,
         TO_CHAR(b.start_time, 'HH24:MI:SS') AS start_time,
         TO_CHAR(b.end_time, 'HH24:MI:SS') AS end_time,
         b.attendees, b.status, b.admin_notes, b.reviewed_by, b.reviewed_at,
         b.created_at, b.updated_at
       FROM bookings b
       JOIN halls h ON h.id = b.hall_id
       JOIN users u ON u.id = b.user_id
       WHERE ($1::booking_status IS NULL OR b.status = $1)
         AND ($2::bigint IS NULL OR b.hall_id = $2)
         AND ($3::date IS NULL OR b.booking_date = $3::date)
       ORDER BY
         CASE WHEN b.status = 'pending' THEN 0 ELSE 1 END ASC,
         b.booking_date ASC,
         b.start_time ASC,
         b.id DESC`,
      [query.status ?? null, query.hall_id ?? null, query.date ?? null],
    );

    const parsedBookings = z.array(bookingRowSchema).safeParse(result.rows);
    if (!parsedBookings.success) {
      console.error("Admin bookings failed validation", parsedBookings.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    res.json({ bookings: parsedBookings.data });
  }),
);

adminRouter.patch(
  "/bookings/:id",
  asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new HttpError(401, "Authentication required");
    }
    const adminId = req.user.id;

    const params = reviewBookingParamsSchema.parse(req.params);
    const input = reviewBookingBodySchema.parse(req.body);

    const updatedBooking = await withTransaction(async (client) => {
      const existingResult = await client.query(
        `SELECT
           b.id, b.user_id, b.hall_id, b.event_name,
           TO_CHAR(b.booking_date, 'YYYY-MM-DD') AS booking_date,
           TO_CHAR(b.start_time, 'HH24:MI:SS') AS start_time,
           TO_CHAR(b.end_time, 'HH24:MI:SS') AS end_time,
           b.attendees, b.status,
           h.is_active AS hall_is_active,
           h.capacity AS hall_capacity
         FROM bookings b
         JOIN halls h ON h.id = b.hall_id
         WHERE b.id = $1
         FOR UPDATE OF b`,
        [params.id],
      );

      const existing = existingResult.rows[0] as
        | {
            id: unknown;
            user_id: unknown;
            hall_id: unknown;
            event_name: string;
            booking_date: string;
            start_time: string;
            end_time: string;
            attendees: number;
            status: string;
            hall_is_active: boolean;
            hall_capacity: number;
          }
        | undefined;

      if (!existing) {
        throw new HttpError(404, "Booking not found");
      }

      if (existing.status !== "pending") {
        throw new HttpError(
          409,
          `Cannot ${input.status === "approved" ? "approve" : "reject"} a booking with status '${existing.status}'`,
        );
      }

      const hallId = Number(existing.hall_id);

      if (input.status === "approved") {
        if (!existing.hall_is_active) {
          throw new HttpError(400, "Cannot approve booking for an inactive hall");
        }

        if (existing.attendees > existing.hall_capacity) {
          throw new HttpError(
            400,
            `Attendees exceed hall capacity of ${existing.hall_capacity}`,
          );
        }

        const blockConflict = await hasOverlappingMaintenanceBlock(client, {
          hallId,
          date: existing.booking_date,
          startTime: existing.start_time,
          endTime: existing.end_time,
        });
        if (blockConflict) {
          throw new HttpError(
            409,
            "Cannot approve booking during a scheduled maintenance block",
          );
        }
      }

      let updateResult;
      try {
        updateResult = await client.query(
          `UPDATE bookings
           SET status = $1::booking_status,
               admin_notes = $2,
               reviewed_by = $3,
               reviewed_at = NOW(),
               updated_at = NOW()
           WHERE id = $4
           RETURNING
             id, user_id, hall_id, event_name, event_description,
             TO_CHAR(booking_date, 'YYYY-MM-DD') AS booking_date,
             TO_CHAR(start_time, 'HH24:MI:SS') AS start_time,
             TO_CHAR(end_time, 'HH24:MI:SS') AS end_time,
             attendees, status, admin_notes, reviewed_by, reviewed_at,
             created_at, updated_at`,
          [input.status, input.adminNotes, adminId, params.id],
        );
      } catch (error: unknown) {
        if (isPgExclusionViolation(error)) {
          throw new HttpError(
            409,
            "Booking overlaps with an already approved booking",
          );
        }
        throw error;
      }

      const parsedBooking = bookingRowSchema.safeParse(updateResult.rows[0]);
      if (!parsedBooking.success) {
        console.error(
          "Updated booking failed validation",
          parsedBooking.error.issues,
        );
        throw new HttpError(500, "Internal server error");
      }

      await client.query(
        `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, 'booking', $3, $4::jsonb)`,
        [
          adminId,
          input.status === "approved" ? "booking.approved" : "booking.rejected",
          params.id,
          JSON.stringify({
            hallId,
            bookingDate: existing.booking_date,
            startTime: existing.start_time,
            endTime: existing.end_time,
            previousStatus: existing.status,
            newStatus: input.status,
            adminNotes: input.adminNotes,
          }),
        ],
      );

      return parsedBooking.data;
    });

    res.json({ booking: updatedBooking });
  }),
);

adminRouter.post(
  "/blocks",
  asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new HttpError(401, "Authentication required");
    }
    const adminId = req.user.id;

    const input = createBlockBodySchema.parse(req.body);

    const createdBlock = await withTransaction(async (client) => {
      const hallResult = await client.query(
        `SELECT id FROM halls WHERE id = $1`,
        [input.hallId],
      );
      if (hallResult.rows.length === 0) {
        throw new HttpError(404, "Hall not found");
      }

      const insertResult = await client.query(
        `INSERT INTO hall_blocks (hall_id, block_date, start_time, end_time, reason, created_by)
         VALUES ($1, $2::date, $3::time, $4::time, $5, $6)
         RETURNING
           id, hall_id,
           TO_CHAR(block_date, 'YYYY-MM-DD') AS block_date,
           TO_CHAR(start_time, 'HH24:MI:SS') AS start_time,
           TO_CHAR(end_time, 'HH24:MI:SS') AS end_time,
           reason, created_by, created_at`,
        [
          input.hallId,
          input.blockDate,
          input.startTime,
          input.endTime,
          input.reason,
          adminId,
        ],
      );

      const parsedBlock = blockRowSchema.safeParse(insertResult.rows[0]);
      if (!parsedBlock.success) {
        console.error("Created block failed validation", parsedBlock.error.issues);
        throw new HttpError(500, "Internal server error");
      }

      await client.query(
        `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details)
         VALUES ($1, 'hall_block.created', 'hall_block', $2, $3::jsonb)`,
        [
          adminId,
          parsedBlock.data.id,
          JSON.stringify({
            hallId: input.hallId,
            blockDate: input.blockDate,
            startTime: input.startTime,
            endTime: input.endTime,
            reason: input.reason,
          }),
        ],
      );

      return parsedBlock.data;
    });

    res.status(201).json({ block: createdBlock });
  }),
);

adminRouter.get(
  "/blocks",
  asyncHandler(async (req, res) => {
    const query = adminBlocksQuerySchema.parse(req.query);

    const result = await pool.query(
      `SELECT
         hb.id, hb.hall_id,
         h.name AS hall_name,
         TO_CHAR(hb.block_date, 'YYYY-MM-DD') AS block_date,
         TO_CHAR(hb.start_time, 'HH24:MI:SS') AS start_time,
         TO_CHAR(hb.end_time, 'HH24:MI:SS') AS end_time,
         hb.reason, hb.created_by, hb.created_at
       FROM hall_blocks hb
       JOIN halls h ON h.id = hb.hall_id
       WHERE ($1::bigint IS NULL OR hb.hall_id = $1)
         AND ($2::date IS NULL OR hb.block_date = $2::date)
       ORDER BY hb.block_date ASC, hb.start_time ASC, hb.id DESC`,
      [query.hall_id ?? null, query.date ?? null],
    );

    const parsedBlocks = z.array(blockRowSchema).safeParse(result.rows);
    if (!parsedBlocks.success) {
      console.error("Admin blocks failed validation", parsedBlocks.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    res.json({ blocks: parsedBlocks.data });
  }),
);
