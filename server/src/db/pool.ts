import { Pool } from "pg";
import { env } from "../config";

export const pool = new Pool({
  host: env.PGHOST,
  port: env.PGPORT,
  database: env.PGDATABASE,
  user: env.PGUSER,
  password: env.PGPASSWORD,
  max: 10,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL client error", error);
});
