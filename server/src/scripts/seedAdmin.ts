import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool } from "../db/pool";

const BCRYPT_SALT_ROUNDS = 12;

const adminSeedEnvSchema = z.object({
  ADMIN_FULL_NAME: z
    .string()
    .trim()
    .min(2, "ADMIN_FULL_NAME must be at least 2 characters")
    .max(100, "ADMIN_FULL_NAME must be at most 100 characters"),
  ADMIN_EMAIL: z
    .string()
    .trim()
    .toLowerCase()
    .max(255)
    .pipe(z.email("ADMIN_EMAIL must be a valid email")),
  ADMIN_PASSWORD: z
    .string()
    .min(8, "ADMIN_PASSWORD must be at least 8 characters")
    .max(128, "ADMIN_PASSWORD must be at most 128 characters"),
  ADMIN_PHONE: z
    .preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? null : value),
      z.string().trim().min(7).max(20).nullable().optional(),
    )
    .transform((value) => value ?? null),
});

async function seedAdmin(): Promise<void> {
  const parsed = adminSeedEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({
      field: issue.path.map((part) => String(part)).join("."),
      message: issue.message,
    }));
    console.error("Invalid admin seed environment variables:", issues);
    process.exitCode = 1;
    return;
  }

  const { ADMIN_FULL_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_PHONE } = parsed.data;

  const existing = await pool.query(
    `SELECT id, role
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [ADMIN_EMAIL],
  );

  if (existing.rows.length > 0) {
    console.log("Admin seed skipped: an account with the configured email already exists.");
    return;
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_SALT_ROUNDS);

  const inserted = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, phone, role)
     VALUES ($1, $2, $3, $4, 'admin')
     ON CONFLICT ((LOWER(email))) DO NOTHING
     RETURNING id`,
    [ADMIN_FULL_NAME, ADMIN_EMAIL, passwordHash, ADMIN_PHONE],
  );

  if (inserted.rows.length === 0) {
    console.log("Admin seed skipped: an account with the configured email already exists.");
    return;
  }

  console.log(`Admin account seeded successfully (user id: ${String(inserted.rows[0].id)}).`);
}

seedAdmin()
  .catch((error: unknown) => {
    console.error("Failed to seed admin account", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
