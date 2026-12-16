import jwt, { type SignOptions } from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config";
import { HttpError } from "../http/errors";
import { userRoleSchema, type UserRole } from "../schemas/auth";

const tokenPayloadSchema = z.object({
  sub: z
    .string()
    .regex(/^\d+$/)
    .transform((value) => Number(value))
    .refine((value) => Number.isSafeInteger(value) && value > 0),
  email: z.email(),
  role: userRoleSchema,
});

export interface AccessTokenPayload {
  userId: number;
  email: string;
  role: UserRole;
}

export function signAccessToken(user: {
  id: number;
  email: string;
  role: UserRole;
}): string {
  const options: SignOptions = {
    algorithm: "HS256",
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    subject: String(user.id),
  };

  return jwt.sign(
    {
      email: user.email,
      role: user.role,
    },
    env.JWT_SECRET,
    options,
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  let decoded: unknown;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    throw new HttpError(401, "Invalid or expired token");
  }

  const parsed = tokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    throw new HttpError(401, "Invalid or expired token");
  }

  return {
    userId: parsed.data.sub,
    email: parsed.data.email,
    role: parsed.data.role,
  };
}
