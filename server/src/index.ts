import { createApp } from "./app";
import { env } from "./config";
import { pool } from "./db/pool";

async function main(): Promise<void> {
  await pool.query("SELECT 1");

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`HallBook API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, closing HallBook API`);
    server.close(() => {
      pool
        .end()
        .then(() => {
          process.exit(0);
        })
        .catch((error: unknown) => {
          console.error("Failed to close PostgreSQL pool", error);
          process.exit(1);
        });
    });
  };

  process.once("SIGINT", () => {
    shutdown("SIGINT");
  });
  process.once("SIGTERM", () => {
    shutdown("SIGTERM");
  });
}

main().catch((error: unknown) => {
  console.error("Failed to start HallBook API", error);
  process.exit(1);
});
