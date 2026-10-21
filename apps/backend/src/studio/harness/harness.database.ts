export function assertHarnessDatabase(env: NodeJS.ProcessEnv = process.env) {
  const source = env.LOCAL_DATABASE_URL;
  if (
    !source ||
    env.NODE_ENV === "production" ||
    env.RENDER === "true" ||
    !["localhost", "127.0.0.1"].includes(new URL(source).hostname)
  )
    throw new Error(
      "Harness development requires LOCAL_DATABASE_URL on local Postgres. Remote fallback is disabled.",
    );
}
