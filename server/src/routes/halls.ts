import { Router } from "express";
import { pool } from "../db/pool";
import { asyncHandler } from "../http/asyncHandler";
import { HttpError } from "../http/errors";
import { requireAuth } from "../middleware/auth";
import {
  favouritesResponseSchema,
  hallParamsSchema,
  hallRowListSchema,
  hallsQuerySchema,
  hallsResponseSchema,
  type HallSortOption,
} from "../schemas/hall";

export const hallsRouter = Router();

const ORDER_BY_CLAUSE: Record<HallSortOption, string> = {
  id: "id ASC",
  name_asc: "LOWER(name) ASC, id ASC",
  name_desc: "LOWER(name) DESC, id ASC",
  capacity_asc: "capacity ASC, id ASC",
  capacity_desc: "capacity DESC, id ASC",
  price_asc: "hourly_rate ASC NULLS LAST, id ASC",
  price_desc: "hourly_rate DESC NULLS LAST, id ASC",
};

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
    const search = query.data.search && query.data.search.length > 0 ? query.data.search : null;
    const minCapacity = query.data.minCapacity ?? null;
    const hallType =
      query.data.hallType && query.data.hallType.length > 0 ? query.data.hallType : null;
    const facilities =
      query.data.facilities && query.data.facilities.length > 0
        ? query.data.facilities.map((f) => f.toLowerCase())
        : null;
    const orderBy = ORDER_BY_CLAUSE[query.data.sort ?? "id"];

    const result = await pool.query(
      `SELECT id, name, location, capacity, description,
              hall_type, facilities, image_url, hourly_rate,
              is_active, created_at
       FROM halls
       WHERE ($1::boolean IS NULL OR is_active = $1)
         AND (
           $2::text IS NULL
           OR name ILIKE '%' || $2 || '%'
           OR location ILIKE '%' || $2 || '%'
           OR COALESCE(description, '') ILIKE '%' || $2 || '%'
           OR hall_type ILIKE '%' || $2 || '%'
           OR EXISTS (
             SELECT 1
             FROM unnest(facilities) AS f
             WHERE f ILIKE '%' || $2 || '%'
           )
         )
         AND ($3::integer IS NULL OR capacity >= $3)
         AND ($4::text IS NULL OR LOWER(hall_type) = LOWER($4))
         AND (
           $5::text[] IS NULL
           OR (
             SELECT COUNT(DISTINCT LOWER(f))
             FROM unnest(facilities) AS f
             WHERE LOWER(f) = ANY($5::text[])
           ) = cardinality($5::text[])
         )
       ORDER BY ${orderBy}`,
      [active, search, minCapacity, hallType, facilities],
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

hallsRouter.get(
  "/favourites",
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;

    const result = await pool.query(
      `SELECT h.id, h.name, h.location, h.capacity, h.description,
              h.hall_type, h.facilities, h.image_url, h.hourly_rate,
              h.is_active, h.created_at
       FROM member_favourites mf
       INNER JOIN halls h ON h.id = mf.hall_id
       WHERE mf.user_id = $1
       ORDER BY mf.created_at DESC, h.id ASC`,
      [userId],
    );

    const rows = hallRowListSchema.safeParse(result.rows);
    if (!rows.success) {
      console.error("Favourite hall rows failed validation", rows.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    const hallIds = rows.data.map((hall) => hall.id);
    const body = favouritesResponseSchema.safeParse({
      hallIds,
      halls: rows.data,
    });

    if (!body.success) {
      console.error("Favourites response failed validation", body.error.issues);
      throw new HttpError(500, "Internal server error");
    }

    res.json(body.data);
  }),
);

hallsRouter.post(
  "/:id/favourite",
  requireAuth,
  asyncHandler(async (req, res) => {
    const params = hallParamsSchema.safeParse(req.params);
    if (!params.success) {
      throw new HttpError(400, "Invalid hall id");
    }

    const hallCheck = await pool.query(`SELECT id FROM halls WHERE id = $1`, [
      params.data.id,
    ]);
    if (hallCheck.rows.length === 0) {
      throw new HttpError(404, "Hall not found");
    }

    await pool.query(
      `INSERT INTO member_favourites (user_id, hall_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, hall_id) DO NOTHING`,
      [req.user!.id, params.data.id],
    );

    res.status(201).json({
      hallId: params.data.id,
      isFavourite: true,
    });
  }),
);

hallsRouter.delete(
  "/:id/favourite",
  requireAuth,
  asyncHandler(async (req, res) => {
    const params = hallParamsSchema.safeParse(req.params);
    if (!params.success) {
      throw new HttpError(400, "Invalid hall id");
    }

    await pool.query(
      `DELETE FROM member_favourites
       WHERE user_id = $1 AND hall_id = $2`,
      [req.user!.id, params.data.id],
    );

    res.json({
      hallId: params.data.id,
      isFavourite: false,
    });
  }),
);

hallsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const params = hallParamsSchema.safeParse(req.params);
    if (!params.success) {
      throw new HttpError(400, "Invalid hall id");
    }

    const result = await pool.query(
      `SELECT id, name, location, capacity, description,
              hall_type, facilities, image_url, hourly_rate,
              is_active, created_at
       FROM halls
       WHERE id = $1`,
      [params.data.id],
    );

    if (result.rows.length === 0) {
      throw new HttpError(404, "Hall not found");
    }

    const rows = hallRowListSchema.safeParse(result.rows);
    if (!rows.success || !rows.data[0]) {
      console.error("Hall row failed response validation");
      throw new HttpError(500, "Internal server error");
    }

    res.json({ hall: rows.data[0] });
  }),
);
