import { z } from "zod";

const userIdSchema = z.preprocess((value) => {
  if (typeof value === "bigint") {
    return Number(value);
  }
  if (typeof value === "string" && /^\d+$/.test(value)) {
    return Number(value);
  }
  return value;
}, z.number().int().positive().max(Number.MAX_SAFE_INTEGER));

const createdAtSchema = z.preprocess((value) => {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
}, z.iso.datetime());

export const userRoleSchema = z.enum(["member", "admin"]);

export const userRowSchema = z
  .object({
    id: userIdSchema,
    full_name: z.string().min(2).max(100),
    email: z.email().max(255),
    phone: z.string().max(20).nullable(),
    role: userRoleSchema,
    is_active: z.boolean(),
    notify_booking_updates: z.boolean().optional(),
    notify_cancellation_updates: z.boolean().optional(),
    created_at: createdAtSchema,
  })
  .transform((row) => ({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    isActive: row.is_active,
    notifyBookingUpdates: row.notify_booking_updates ?? true,
    notifyCancellationUpdates: row.notify_cancellation_updates ?? true,
    createdAt: row.created_at,
  }));

export const registerBodySchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name must be at most 100 characters"),
    email: z.string().trim().toLowerCase().max(255).pipe(z.email()),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be at most 128 characters"),
    phone: z
      .preprocess(
        (value) => (typeof value === "string" && value.trim() === "" ? null : value),
        z
          .string()
          .trim()
          .min(7, "Phone number must be at least 7 characters")
          .max(20, "Phone number must be at most 20 characters")
          .nullable()
          .optional(),
      )
      .transform((value) => value ?? null),
  })
  .strict();

export const loginBodySchema = z
  .object({
    email: z.string().trim().toLowerCase().max(255).pipe(z.email()),
    password: z.string().min(1, "Password is required").max(128),
  })
  .strict();

export const updateProfileBodySchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name must be at most 100 characters")
      .optional(),
    phone: z
      .preprocess(
        (value) => (typeof value === "string" && value.trim() === "" ? null : value),
        z
          .string()
          .trim()
          .min(7, "Phone number must be at least 7 characters")
          .max(20, "Phone number must be at most 20 characters")
          .nullable()
          .optional(),
      ),
    notifyBookingUpdates: z.boolean().optional(),
    notifyCancellationUpdates: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.fullName !== undefined ||
      data.phone !== undefined ||
      data.notifyBookingUpdates !== undefined ||
      data.notifyCancellationUpdates !== undefined,
    { message: "At least one profile or preference field must be provided" },
  );

export type UserRole = z.infer<typeof userRoleSchema>;
export type AuthUser = z.infer<typeof userRowSchema>;
