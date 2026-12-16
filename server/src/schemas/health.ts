import { z } from "zod";

export const healthResponseSchema = z
  .object({
    status: z.enum(["ok", "error"]),
    database: z.enum(["connected", "disconnected"]),
  })
  .refine(
    (body) =>
      (body.status === "ok" && body.database === "connected") ||
      (body.status === "error" && body.database === "disconnected"),
    { message: "Health status does not match database state" },
  );

export type HealthResponse = z.infer<typeof healthResponseSchema>;
