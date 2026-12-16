import { Router } from "express";
import { pool } from "../db/pool";
import { asyncHandler } from "../http/asyncHandler";
import { HttpError } from "../http/errors";
import { healthResponseSchema } from "../schemas/health";

export const healthRouter = Router();

healthRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    let body: { status: "ok" | "error"; database: "connected" | "disconnected" };

    try {
      await pool.query("SELECT 1");
      body = { status: "ok", database: "connected" };
    } catch (error) {
      console.error("Health check database query failed", error);
      body = { status: "error", database: "disconnected" };
    }

    const parsed = healthResponseSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(500, "Internal server error");
    }

    res.status(parsed.data.status === "ok" ? 200 : 503).json(parsed.data);
  }),
);
