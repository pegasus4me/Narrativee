import "dotenv/config";
import { additionalFiles } from "@trigger.dev/build/extensions/core";
import { defineConfig } from "@trigger.dev/sdk";

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF as string,
  dirs: ["./src/trigger"],
  runtime: "node",
  maxDuration: 1800,
  retries: { enabledInDev: true },
  build: {
    // The hosted DATABASE_URL verifies TLS against this CA (sslrootcert=certs/supabase-ca.crt).
    extensions: [additionalFiles({ files: ["./certs/supabase-ca.crt"] })],
  },
});
