import "dotenv/config";
import { defineConfig } from "@trigger.dev/sdk";

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF as string,  
  dirs: ["./src/trigger"],
  runtime: "node",
  maxDuration: 1800,
  retries: { enabledInDev: true },
});
