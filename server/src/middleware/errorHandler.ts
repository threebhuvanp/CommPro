import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { HttpError } from "../http/errors";

function formatZodIssues(error: ZodError): { path: string; message: string }[] {
  return error.issues.map((issue) => ({
    path: issue.path.map((part) => String(part)).join("."),
    message: issue.message,
  }));
}

function isInvalidJson(error: unknown): error is SyntaxError {
  return (
    error instanceof SyntaxError &&
    "status" in error &&
    (error as { status?: number }).status === 400
  );
}

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    error: "Not found",
    path: req.originalUrl,
  });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (isInvalidJson(error)) {
    res.status(400).json({ error: "Invalid JSON" });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: "Invalid request",
      details: formatZodIssues(error),
    });
    return;
  }

  if (error instanceof HttpError) {
    const body: { error: string; details?: unknown } = { error: error.message };
    if (error.statusCode < 500 && error.details !== undefined) {
      body.details = error.details;
    }
    res.status(error.statusCode).json(body);
    return;
  }

  console.error(error);
  res.status(500).json({ error: "Internal server error" });
};
