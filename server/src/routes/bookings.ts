import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool";
import { asyncHandler } from "../http/asyncHandler";
import { HttpError } from "../http/errors";
import { requireAuth, requireRole } from "../middleware/auth";
import {
  availabilityQuerySchema,
  bookingRowSchema,
  createBookingBodySchema,
  myBookingsQuerySchema,
} from "../schemas/booking";
import {
  hasOverlappingApprovedBooking,
  hasOverlappingMaintenanceBlock,
} from "../services/availability";

const slotRowSchema = z.object({
  start_time: z.string(),
  end_time: z.string(),
});

const blockSlotRowSchema = slotRowSchema.extend({
  reason: z.string(),
});

export const bookingsRouter = Router();

bookingsRouter.post(
  "/",
  requireAuth,
  requireRole(["member"], "Only members can create bookings"),
  asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new HttpError(401, "Authentication required");
    }

    const input = createBookingBodySchema.parse(req.body);

    const hallResult = await pool.query(
      `SELECT id, name, capacity, is_active
       FROM halls
       WHERE id = $1`,
      [input.hallId],
    );

    const hall = hallResult.rows[0] as
      | { id: unknown; name: string; capacity: number; is_active: boolean }
      | undefined;

    if (!hall) {
      throw new HttpError(404, "Hall not found");
    }

    if (!hall.is_active) {
      throw new HttpError(400, "Hall is not active");
    }

    if (input.attendees > hall.capacity) {
      throw new HttpError(
        400,
        `Attendees exceed hall capacity of ${hall.capacity}`,
      );
    }

    const approvedConflict = await hasOverlappingApprovedBooking(pool, {
      hallId: input.hallId,
      date: input.bookingDate,
      startTime: input.startTime,
      endTime: input.endTime,
    });
    if (approvedConflict) {
      throw new HttpError(409, "Hall is already booked for the selected time slot");
    }

    const blockConflict = await hasOverlappingMaintenanceBlock(pool, {
      hallId: input.hallId,
      date: input.bookingDate,
      startTime: input.startTime,
      endTime: input.endTime,
    });
    if (blockConflict) {
      throw new HttpError(
        409,
        "Hall is unavailable due to a scheduled maintenance block",
      );
    }

    const insertResult = await pool.query(
      `INSERT INTO bookings (
         user_id, hall_id, event_name, event_description,
         booking_date, start_time, end_time, attendees, status
       )
       VALUES ($1, $2, $3, $4, $5::date, $6::time, $7::time, $8, 'pending')
       RETURNING
         id, user_id, hall_id, event_name, event_description,
         TO_CHAR(booking_date, 'YYYY-MM-DD') AS booking_date,
         TO_CHAR(start_time, 'HH24:MI:SS') AS start_time,
         TO_CHAR(end_time, 'HH24:MI:SS') AS end_time,
         attendees, status, admin_notes, reviewed_by, reviewed_at,
         created_at, updated_at`,
      [
        req.user.id,
        input.hallId,
        input.eventName,
        input.eventDescription,
        input.bookingDate,
        input.startTime,
        input.endTime,
        input.attendees,
      ],
    );

    const parsedBooking = bookingRowSchema.safeParse(insertResult.rows[0]);
    if (!parsedBooking.success) {
      console.error("Created booking failed validation", parsedBooking.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    res.status(201).json({ booking: parsedBooking.data });
  }),
);

bookingsRouter.get(
  "/my",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new HttpError(401, "Authentication required");
    }

    const query = myBookingsQuerySchema.parse(req.query);

    const result = await pool.query(
      `SELECT
         b.id, b.user_id, b.hall_id,
         h.name AS hall_name,
         h.location AS hall_location,
         b.event_name, b.event_description,
         TO_CHAR(b.booking_date, 'YYYY-MM-DD') AS booking_date,
         TO_CHAR(b.start_time, 'HH24:MI:SS') AS start_time,
         TO_CHAR(b.end_time, 'HH24:MI:SS') AS end_time,
         b.attendees, b.status, b.admin_notes, b.reviewed_by, b.reviewed_at,
         b.created_at, b.updated_at
       FROM bookings b
       JOIN halls h ON h.id = b.hall_id
       WHERE b.user_id = $1
         AND ($2::booking_status IS NULL OR b.status = $2)
       ORDER BY b.booking_date DESC, b.start_time DESC, b.id DESC`,
      [req.user.id, query.status ?? null],
    );

    const parsedBookings = z.array(bookingRowSchema).safeParse(result.rows);
    if (!parsedBookings.success) {
      console.error("Member bookings failed validation", parsedBookings.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    res.json({ bookings: parsedBookings.data });
  }),
);

bookingsRouter.get(
  "/availability",
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = availabilityQuerySchema.parse(req.query);

    const hallResult = await pool.query(
      `SELECT id, name, capacity, is_active
       FROM halls
       WHERE id = $1`,
      [query.hall_id],
    );

    const hall = hallResult.rows[0] as
      | { id: unknown; name: string; capacity: number; is_active: boolean }
      | undefined;

    if (!hall) {
      throw new HttpError(404, "Hall not found");
    }

    const [approvedResult, blockResult] = await Promise.all([
      pool.query(
        `SELECT
           TO_CHAR(start_time, 'HH24:MI:SS') AS start_time,
           TO_CHAR(end_time, 'HH24:MI:SS') AS end_time
         FROM bookings
         WHERE hall_id = $1
           AND booking_date = $2::date
           AND status = 'approved'
         ORDER BY start_time ASC`,
        [query.hall_id, query.date],
      ),
      pool.query(
        `SELECT
           TO_CHAR(start_time, 'HH24:MI:SS') AS start_time,
           TO_CHAR(end_time, 'HH24:MI:SS') AS end_time,
           reason
         FROM hall_blocks
         WHERE hall_id = $1
           AND block_date = $2::date
         ORDER BY start_time ASC`,
        [query.hall_id, query.date],
      ),
    ]);

    const approvedSlots = z.array(slotRowSchema).parse(approvedResult.rows);
    const blockSlots = z.array(blockSlotRowSchema).parse(blockResult.rows);

    const unavailableSlots = [
      ...approvedSlots.map((slot) => ({
        type: "booking" as const,
        startTime: slot.start_time,
        endTime: slot.end_time,
      })),
      ...blockSlots.map((slot) => ({
        type: "maintenance" as const,
        startTime: slot.start_time,
        endTime: slot.end_time,
        reason: slot.reason,
      })),
    ].sort((a, b) => a.startTime.localeCompare(b.startTime));

    res.json({
      hallId: query.hall_id,
      hallName: hall.name,
      capacity: hall.capacity,
      isActive: hall.is_active,
      date: query.date,
      unavailableSlots,
    });
  }),
);
