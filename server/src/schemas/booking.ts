import { z } from "zod";

const positiveIntIdSchema = z.preprocess((value) => {
  if (typeof value === "bigint") {
    return Number(value);
  }
  if (typeof value === "string" && /^\d+$/.test(value)) {
    return Number(value);
  }
  return value;
}, z.number().int().positive().max(Number.MAX_SAFE_INTEGER));

const isoDatetimeSchema = z.preprocess((value) => {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
}, z.iso.datetime());

const nullableIsoDatetimeSchema = z.preprocess((value) => {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
}, z.iso.datetime().nullable());

const dateStringRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeStringRegex = /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

export function isValidCalendarDate(dateStr: string): boolean {
  if (!dateStringRegex.test(dateStr)) {
    return false;
  }
  const parts = dateStr.split("-").map(Number);
  const year = parts[0]!;
  const month = parts[1]!;
  const day = parts[2]!;
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function normalizeTimeString(timeStr: string): string {
  return timeStr.length === 5 ? `${timeStr}:00` : timeStr;
}

export const dateSchema = z
  .string()
  .trim()
  .refine(isValidCalendarDate, "Invalid date (expected YYYY-MM-DD)");

export const futureOrTodayDateSchema = dateSchema.refine(
  (value) => value >= getTodayDateString(),
  "Date cannot be in the past",
);

export const timeSchema = z
  .string()
  .trim()
  .regex(timeStringRegex, "Invalid time (expected HH:MM or HH:MM:SS)")
  .transform(normalizeTimeString);

export const bookingStatusSchema = z.enum([
  "pending",
  "approved",
  "rejected",
  "cancelled",
]);

export const createBookingBodySchema = z
  .object({
    hallId: z.number().int().positive(),
    eventName: z
      .string()
      .trim()
      .min(2, "Event name must be at least 2 characters")
      .max(150, "Event name must be at most 150 characters"),
    eventDescription: z
      .preprocess(
        (value) => (typeof value === "string" && value.trim() === "" ? null : value),
        z.string().trim().max(2000).nullable().optional(),
      )
      .transform((value) => value ?? null),
    bookingDate: futureOrTodayDateSchema,
    startTime: timeSchema,
    endTime: timeSchema,
    attendees: z.number().int().positive("Attendees must be a positive integer"),
  })
  .strict()
  .refine((data) => data.startTime < data.endTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export const availabilityQuerySchema = z
  .object({
    hall_id: positiveIntIdSchema,
    date: dateSchema,
  })
  .strict();

export const monthStringRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const monthAvailabilityQuerySchema = z
  .object({
    hall_id: positiveIntIdSchema,
    month: z
      .string()
      .trim()
      .regex(monthStringRegex, "Invalid month (expected YYYY-MM)"),
  })
  .strict();

export const myBookingsQuerySchema = z
  .object({
    status: bookingStatusSchema.optional(),
  })
  .strict();

export const adminBookingsQuerySchema = z
  .object({
    status: bookingStatusSchema.optional(),
    hall_id: positiveIntIdSchema.optional(),
    date: dateSchema.optional(),
  })
  .strict();

export const reviewBookingParamsSchema = z
  .object({
    id: positiveIntIdSchema,
  })
  .strict();

export const resetBookingsBodySchema = z
  .object({
    confirmation: z.literal("RESET BOOKINGS", {
      error: "Confirmation text must be exactly 'RESET BOOKINGS'",
    }),
  })
  .strict();

export const reviewBookingBodySchema = z
  .object({
    status: z.enum(["approved", "rejected"]),
    adminNotes: z
      .preprocess(
        (value) => (typeof value === "string" && value.trim() === "" ? null : value),
        z.string().trim().max(1000).nullable().optional(),
      )
      .transform((value) => value ?? null),
  })
  .strict();

export const cancelRequestBodySchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(3, "Cancellation reason must be at least 3 characters")
      .max(500, "Cancellation reason must be at most 500 characters"),
  })
  .strict();

export const reviewCancellationBodySchema = z
  .object({
    decision: z.enum(["approved", "rejected"]),
    adminNotes: z
      .preprocess(
        (value) => (typeof value === "string" && value.trim() === "" ? null : value),
        z.string().trim().max(1000).nullable().optional(),
      )
      .transform((value) => value ?? null),
  })
  .strict();

export const createBlockBodySchema = z
  .object({
    hallId: z.number().int().positive(),
    blockDate: futureOrTodayDateSchema,
    startTime: timeSchema,
    endTime: timeSchema,
    reason: z
      .string()
      .trim()
      .min(2, "Reason must be at least 2 characters")
      .max(500, "Reason must be at most 500 characters"),
  })
  .strict()
  .refine((data) => data.startTime < data.endTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export const adminBlocksQuerySchema = z
  .object({
    hall_id: positiveIntIdSchema.optional(),
    date: dateSchema.optional(),
  })
  .strict();

export const bookingRowSchema = z
  .object({
    id: positiveIntIdSchema,
    user_id: positiveIntIdSchema,
    hall_id: positiveIntIdSchema,
    hall_name: z.string().optional(),
    hall_location: z.string().optional(),
    member_name: z.string().optional(),
    member_email: z.string().optional(),
    event_name: z.string(),
    event_description: z.string().nullable(),
    booking_date: z.string(),
    start_time: z.string(),
    end_time: z.string(),
    attendees: z.number().int().positive(),
    status: bookingStatusSchema,
    admin_notes: z.string().nullable(),
    reviewed_by: positiveIntIdSchema.nullable(),
    reviewed_at: nullableIsoDatetimeSchema,
    cancellation_requested_at: nullableIsoDatetimeSchema.optional(),
    cancellation_reason: z.string().nullable().optional(),
    cancellation_status: z.enum(["pending", "approved", "rejected"]).nullable().optional(),
    created_at: isoDatetimeSchema,
    updated_at: isoDatetimeSchema,
  })
  .transform((row) => ({
    id: row.id,
    userId: row.user_id,
    hallId: row.hall_id,
    ...(row.hall_name !== undefined ? { hallName: row.hall_name } : {}),
    ...(row.hall_location !== undefined ? { hallLocation: row.hall_location } : {}),
    ...(row.member_name !== undefined ? { memberName: row.member_name } : {}),
    ...(row.member_email !== undefined ? { memberEmail: row.member_email } : {}),
    eventName: row.event_name,
    eventDescription: row.event_description,
    bookingDate: row.booking_date,
    startTime: row.start_time,
    endTime: row.end_time,
    attendees: row.attendees,
    status: row.status,
    adminNotes: row.admin_notes,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    cancellationRequestedAt: row.cancellation_requested_at ?? null,
    cancellationReason: row.cancellation_reason ?? null,
    cancellationStatus: row.cancellation_status ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

export const blockRowSchema = z
  .object({
    id: positiveIntIdSchema,
    hall_id: positiveIntIdSchema,
    hall_name: z.string().optional(),
    block_date: z.string(),
    start_time: z.string(),
    end_time: z.string(),
    reason: z.string(),
    created_by: positiveIntIdSchema.nullable(),
    created_at: isoDatetimeSchema,
  })
  .transform((row) => ({
    id: row.id,
    hallId: row.hall_id,
    ...(row.hall_name !== undefined ? { hallName: row.hall_name } : {}),
    blockDate: row.block_date,
    startTime: row.start_time,
    endTime: row.end_time,
    reason: row.reason,
    createdBy: row.created_by,
    createdAt: row.created_at,
  }));
