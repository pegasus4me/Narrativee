import "dotenv/config";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { APP_MIGRATIONS, BASE_MIGRATIONS } from "./app-migrations";

async function main() {
  const databaseUrl =
    process.env.NODE_ENV === "production" || process.env.RENDER === "true"
      ? process.env.DATABASE_URL
      : process.env.LOCAL_DATABASE_URL || process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL must be configured before running migrations.",
    );
  }
  const pool = new Pool({
    connectionString: databaseUrl,
  });
  const connection = await pool.connect();
  try {
    await connection.query("BEGIN");
    await connection.query("SET LOCAL lock_timeout = '10s'");
    await connection.query("SET LOCAL statement_timeout = '60s'");
    await connection.query("SELECT pg_advisory_xact_lock(62109)");
    const {
      rows: [base],
    } = await connection.query("SELECT to_regclass('public.user') AS existing");
    if (!base.existing) {
      for (const name of BASE_MIGRATIONS) {
        await connection.query(await readFile(`drizzle/${name}`, "utf8"));
      }
    }
    for (const name of APP_MIGRATIONS) {
      await connection.query(await readFile(`drizzle/${name}`, "utf8"));
    }
    await connection.query("COMMIT");
    console.log("Application schema is ready.");
  } catch (error) {
    await connection.query("ROLLBACK");
    throw error;
  } finally {
    connection.release();
    await pool.end();
  }
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
