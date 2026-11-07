import "dotenv/config";
import { additionalFiles } from "@trigger.dev/build/extensions/core";
import { defineConfig } from "@trigger.dev/sdk";
import { additionalFiles } from "@trigger.dev/build/extensions/core";

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF as string,
  dirs: ["./src/trigger"],
  runtime: "node",
  maxDuration: 1800,
  retries: { enabledInDev: true },
  build: {
    // DATABASE_URL points at certs/supabase-ca.crt (sslmode=verify-full), so ship the CA with the tasks.
    extensions: [additionalFiles({ files: ["./certs/**"] })],
  },
});
