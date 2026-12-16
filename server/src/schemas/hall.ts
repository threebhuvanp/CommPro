import { z } from "zod";

const hallIdSchema = z.preprocess((value) => {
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

const hallRowSchema = z
  .object({
    id: hallIdSchema,
    name: z.string().min(1).max(120),
    location: z.string().min(1),
    capacity: z.number().int().positive(),
    description: z.string().nullable(),
    is_active: z.boolean(),
    created_at: createdAtSchema,
  })
  .transform((row) => ({
    id: row.id,
    name: row.name,
    location: row.location,
    capacity: row.capacity,
    description: row.description,
    isActive: row.is_active,
    createdAt: row.created_at,
  }));

export const hallSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1).max(120),
  location: z.string().min(1),
  capacity: z.number().int().positive(),
  description: z.string().nullable(),
  isActive: z.boolean(),
  createdAt: z.iso.datetime(),
});

export const hallsQuerySchema = z
  .object({
    active: z.enum(["true", "false"]).optional(),
  })
  .strict();

export const hallsResponseSchema = z.object({
  halls: z.array(hallSchema),
});

export const hallRowListSchema = z.array(hallRowSchema);

export type Hall = z.infer<typeof hallSchema>;
