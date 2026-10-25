/** Same rule as the shared pool in `auth/auth.ts`: hosted environments use DATABASE_URL. */
function isHostedEnvironment(env: NodeJS.ProcessEnv): boolean {
  return env.NODE_ENV === "production" || env.RENDER === "true";
}

/**
 * Hosted environments run the harness on the production database. In development the
 * harness must use local Postgres, so a laptop can never write runs into a remote database.
 */
export function assertHarnessDatabase(env: NodeJS.ProcessEnv = process.env) {
  if (isHostedEnvironment(env)) {
    if (!env.DATABASE_URL)
      throw new Error("The hosted harness requires DATABASE_URL.");
    return;
  }
  const source = env.LOCAL_DATABASE_URL;
  if (
    !source ||
    !["localhost", "127.0.0.1"].includes(new URL(source).hostname)
  )
    throw new Error(
      "Harness development requires LOCAL_DATABASE_URL on local Postgres. Remote fallback is disabled.",
    );
}
