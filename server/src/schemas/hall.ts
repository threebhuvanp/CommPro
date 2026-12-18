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
    hall_type: z.string().min(1).max(80),
    facilities: z.array(z.string()),
    image_url: z.string().nullable(),
    hourly_rate: z.number().int().nonnegative().nullable(),
    is_active: z.boolean(),
    created_at: createdAtSchema,
  })
  .transform((row) => ({
    id: row.id,
    name: row.name,
    location: row.location,
    capacity: row.capacity,
    description: row.description,
    hallType: row.hall_type,
    facilities: row.facilities,
    imageUrl: row.image_url,
    hourlyRate: row.hourly_rate,
    isActive: row.is_active,
    createdAt: row.created_at,
  }));

export const hallSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1).max(120),
  location: z.string().min(1),
  capacity: z.number().int().positive(),
  description: z.string().nullable(),
  hallType: z.string().min(1).max(80),
  facilities: z.array(z.string()),
  imageUrl: z.string().nullable(),
  hourlyRate: z.number().int().nonnegative().nullable(),
  isActive: z.boolean(),
  createdAt: z.iso.datetime(),
});

export const hallParamsSchema = z
  .object({
    id: hallIdSchema,
  })
  .strict();

export const hallSortOptions = [
  "id",
  "name_asc",
  "name_desc",
  "capacity_asc",
  "capacity_desc",
  "price_asc",
  "price_desc",
] as const;

export type HallSortOption = (typeof hallSortOptions)[number];

const optionalPositiveIntSchema = z.preprocess((value) => {
  if (value === undefined || value === "") return undefined;
  if (typeof value === "string" && /^\d+$/.test(value)) {
    return Number(value);
  }
  return value;
}, z.number().int().positive().optional());

const optionalFacilitiesSchema = z.preprocess((value) => {
  if (value === undefined || value === "") return undefined;
  const rawList = Array.isArray(value)
    ? value.flatMap((v) => String(v).split(","))
    : String(value).split(",");
  const cleaned = Array.from(
    new Set(rawList.map((item) => item.trim()).filter((item) => item.length > 0)),
  );
  return cleaned.length > 0 ? cleaned : undefined;
}, z.array(z.string().max(100)).max(20).optional());

export const hallsQuerySchema = z
  .object({
    active: z.enum(["true", "false"]).optional(),
    search: z.string().trim().max(120).optional(),
    minCapacity: optionalPositiveIntSchema,
    hallType: z.string().trim().max(80).optional(),
    facilities: optionalFacilitiesSchema,
    sort: z.enum(hallSortOptions).optional(),
  })
  .strict();

export const hallsResponseSchema = z.object({
  halls: z.array(hallSchema),
});

export const favouritesResponseSchema = z.object({
  hallIds: z.array(z.number().int().positive()),
  halls: z.array(hallSchema),
});

export const hallRowListSchema = z.array(hallRowSchema);

export type Hall = z.infer<typeof hallSchema>;
