import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool";
import { asyncHandler } from "../http/asyncHandler";
import { HttpError } from "../http/errors";
import { requireAuth, requireRole } from "../middleware/auth";
import {
  availabilityQuerySchema,
  bookingRowSchema,
  cancelRequestBodySchema,
  createBookingBodySchema,
  monthAvailabilityQuerySchema,
  myBookingsQuerySchema,
  reviewBookingParamsSchema,
} from "../schemas/booking";
import {
  buildMonthlyAvailabilityDays,
  hasOverlappingApprovedBooking,
  hasOverlappingMaintenanceBlock,
} from "../services/availability";

const slotRowSchema = z.object({
  start_time: z.string(),
  end_time: z.string(),
});

const datedSlotRowSchema = slotRowSchema.extend({
  slot_date: z.string(),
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
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      await client.query(`SELECT pg_advisory_xact_lock($1)`, [input.hallId]);

      const hallResult = await client.query(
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

      const approvedConflict = await hasOverlappingApprovedBooking(client, {
        hallId: input.hallId,
        date: input.bookingDate,
        startTime: input.startTime,
        endTime: input.endTime,
      });
      if (approvedConflict) {
        throw new HttpError(409, "Hall is already booked for the selected time slot");
      }

      const blockConflict = await hasOverlappingMaintenanceBlock(client, {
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

      const insertResult = await client.query(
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

      await client.query("COMMIT");
      res.status(201).json({ booking: parsedBooking.data });
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback errors
      }
      throw error;
    } finally {
      client.release();
    }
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
         b.cancellation_requested_at, b.cancellation_reason, b.cancellation_status,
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

bookingsRouter.post(
  "/:id/cancel-request",
  requireAuth,
  requireRole(["member"], "Only members can request booking cancellations"),
  asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new HttpError(401, "Authentication required");
    }

    const params = reviewBookingParamsSchema.parse(req.params);
    const input = cancelRequestBodySchema.parse(req.body);
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const existingResult = await client.query(
        `SELECT id, user_id, hall_id, event_name, status, cancellation_status
         FROM bookings
         WHERE id = $1
         FOR UPDATE`,
        [params.id],
      );

      const existing = existingResult.rows[0] as
        | {
            id: unknown;
            user_id: unknown;
            hall_id: unknown;
            event_name: string;
            status: string;
            cancellation_status: string | null;
          }
        | undefined;

      if (!existing) {
        throw new HttpError(404, "Booking not found");
      }

      if (Number(existing.user_id) !== req.user.id) {
        throw new HttpError(403, "You can only request cancellation for your own bookings");
      }

      if (existing.status !== "pending" && existing.status !== "approved") {
        throw new HttpError(
          409,
          `Cannot request cancellation for a booking with status '${existing.status}'`,
        );
      }

      if (existing.cancellation_status === "pending") {
        throw new HttpError(409, "A cancellation request is already pending review");
      }

      const updateResult = await client.query(
        `UPDATE bookings
         SET cancellation_requested_at = NOW(),
             cancellation_reason = $1,
             cancellation_status = 'pending',
             updated_at = NOW()
         WHERE id = $2
         RETURNING
           id, user_id, hall_id, event_name, event_description,
           TO_CHAR(booking_date, 'YYYY-MM-DD') AS booking_date,
           TO_CHAR(start_time, 'HH24:MI:SS') AS start_time,
           TO_CHAR(end_time, 'HH24:MI:SS') AS end_time,
           attendees, status, admin_notes, reviewed_by, reviewed_at,
           cancellation_requested_at, cancellation_reason, cancellation_status,
           created_at, updated_at`,
        [input.reason, params.id],
      );

      await client.query(
        `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details)
         VALUES ($1, 'booking.cancellation_requested', 'booking', $2, $3::jsonb)`,
        [
          req.user.id,
          params.id,
          JSON.stringify({
            hallId: Number(existing.hall_id),
            previousStatus: existing.status,
            reason: input.reason,
          }),
        ],
      );

      const parsedBooking = bookingRowSchema.safeParse(updateResult.rows[0]);
      if (!parsedBooking.success) {
        console.error("Updated booking failed validation", parsedBooking.error.issues);
        throw new HttpError(500, "Internal server error");
      }

      await client.query("COMMIT");
      res.json({ booking: parsedBooking.data });
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback errors
      }
      throw error;
    } finally {
      client.release();
    }
  }),
);

bookingsRouter.get(
  "/:id/timeline",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new HttpError(401, "Authentication required");
    }

    const params = reviewBookingParamsSchema.parse(req.params);

    const bookingResult = await pool.query(
      `SELECT
         b.id, b.user_id, b.status, b.admin_notes,
         b.reviewed_at, b.cancellation_requested_at,
         b.cancellation_reason, b.cancellation_status,
         b.created_at, b.updated_at
       FROM bookings b
       WHERE b.id = $1`,
      [params.id],
    );

    const booking = bookingResult.rows[0] as
      | {
          id: unknown;
          user_id: unknown;
          status: string;
          admin_notes: string | null;
          reviewed_at: Date | string | null;
          cancellation_requested_at: Date | string | null;
          cancellation_reason: string | null;
          cancellation_status: string | null;
          created_at: Date | string;
          updated_at: Date | string;
        }
      | undefined;

    if (!booking) {
      throw new HttpError(404, "Booking not found");
    }

    if (req.user.role !== "admin" && Number(booking.user_id) !== req.user.id) {
      throw new HttpError(403, "Forbidden");
    }

    const logsResult = await pool.query(
      `SELECT action, details, created_at
       FROM audit_logs
       WHERE entity_type = 'booking' AND entity_id = $1
       ORDER BY created_at ASC, id ASC`,
      [params.id],
    );

    const toIso = (val: Date | string): string =>
      val instanceof Date ? val.toISOString() : val;

    const events: {
      event: string;
      label: string;
      detail: string | null;
      timestamp: string;
    }[] = [
      {
        event: "booking.submitted",
        label: "Reservation Request Submitted",
        detail: "Awaiting administrator review.",
        timestamp: toIso(booking.created_at),
      },
    ];

    for (const row of logsResult.rows as {
      action: string;
      details: Record<string, unknown> | null;
      created_at: Date | string;
    }[]) {
      const notes =
        typeof row.details?.adminNotes === "string"
          ? row.details.adminNotes
          : typeof row.details?.reason === "string"
            ? row.details.reason
            : null;

      if (row.action === "booking.approved") {
        events.push({
          event: row.action,
          label: "Reservation Approved",
          detail: notes,
          timestamp: toIso(row.created_at),
        });
      } else if (row.action === "booking.rejected") {
        events.push({
          event: row.action,
          label: "Reservation Rejected",
          detail: notes,
          timestamp: toIso(row.created_at),
        });
      } else if (row.action === "booking.cancellation_requested") {
        events.push({
          event: row.action,
          label: "Cancellation Requested",
          detail: notes,
          timestamp: toIso(row.created_at),
        });
      } else if (row.action === "booking.cancellation_approved") {
        events.push({
          event: row.action,
          label: "Cancellation Approved",
          detail: notes,
          timestamp: toIso(row.created_at),
        });
      } else if (row.action === "booking.cancellation_rejected") {
        events.push({
          event: row.action,
          label: "Cancellation Request Declined",
          detail: notes,
          timestamp: toIso(row.created_at),
        });
      }
    }

    res.json({ bookingId: params.id, events });
  }),
);

bookingsRouter.get(
  "/availability/month",
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = monthAvailabilityQuerySchema.parse(req.query);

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

    const monthStart = `${query.month}-01`;

    const [approvedResult, blockResult] = await Promise.all([
      pool.query(
        `SELECT
           TO_CHAR(booking_date, 'YYYY-MM-DD') AS slot_date,
           TO_CHAR(start_time, 'HH24:MI:SS') AS start_time,
           TO_CHAR(end_time, 'HH24:MI:SS') AS end_time
         FROM bookings
         WHERE hall_id = $1
           AND status = 'approved'
           AND booking_date >= $2::date
           AND booking_date < ($2::date + INTERVAL '1 month')
         ORDER BY booking_date ASC, start_time ASC`,
        [query.hall_id, monthStart],
      ),
      pool.query(
        `SELECT
           TO_CHAR(block_date, 'YYYY-MM-DD') AS slot_date,
           TO_CHAR(start_time, 'HH24:MI:SS') AS start_time,
           TO_CHAR(end_time, 'HH24:MI:SS') AS end_time
         FROM hall_blocks
         WHERE hall_id = $1
           AND block_date >= $2::date
           AND block_date < ($2::date + INTERVAL '1 month')
         ORDER BY block_date ASC, start_time ASC`,
        [query.hall_id, monthStart],
      ),
    ]);

    const approvedRows = z.array(datedSlotRowSchema).parse(approvedResult.rows);
    const blockRows = z.array(datedSlotRowSchema).parse(blockResult.rows);

    const days = buildMonthlyAvailabilityDays({
      month: query.month,
      bookings: approvedRows.map((row) => ({
        date: row.slot_date,
        startTime: row.start_time,
        endTime: row.end_time,
      })),
      blocks: blockRows.map((row) => ({
        date: row.slot_date,
        startTime: row.start_time,
        endTime: row.end_time,
      })),
    });

    res.json({
      hallId: query.hall_id,
      hallName: hall.name,
      capacity: hall.capacity,
      isActive: hall.is_active,
      month: query.month,
      days,
    });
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
