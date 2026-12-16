import { Router } from "express";
import { pool } from "../db/pool";
import { asyncHandler } from "../http/asyncHandler";
import { HttpError } from "../http/errors";
import { hallRowListSchema, hallsQuerySchema, hallsResponseSchema } from "../schemas/hall";

export const hallsRouter = Router();

hallsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = hallsQuerySchema.safeParse(req.query);
    if (!query.success) {
      throw new HttpError(
        400,
        "Invalid request",
        query.error.issues.map((issue) => ({
          path: issue.path.map((part) => String(part)).join("."),
          message: issue.message,
        })),
      );
    }

    const active = query.data.active === undefined ? null : query.data.active === "true";

    const result = await pool.query(
      `SELECT id, name, location, capacity, description, is_active, created_at
       FROM halls
       WHERE ($1::boolean IS NULL OR is_active = $1)
       ORDER BY id ASC`,
      [active],
    );

    const rows = hallRowListSchema.safeParse(result.rows);
    if (!rows.success) {
      console.error("Hall rows failed response validation", rows.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    const body = hallsResponseSchema.safeParse({ halls: rows.data });
    if (!body.success) {
      console.error("Hall response failed validation", body.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    res.json(body.data);
  }),
);
