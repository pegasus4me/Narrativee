import { verifyBillingConfiguration } from "./billing/readiness";
import { billingRouter, stripeWebhook } from "./billing/billing.routes";
import { recoverAbandoned } from "./usage/ledger";
import { retryStripeEvents } from "./billing/webhooks";
import { stripeSetting } from "./billing/stripe-env";
import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { toNodeHandler } from "better-auth/node";
import { auth, pool } from "./auth/auth";
import { analysisRouter } from "./analysis/analysis.routes";
import { brandRouter } from "./Brand/brands/brand.routes";
import { brandBrainRouter } from "./Brand/brand-brain/brand-brain.routes";
import { studioRouter } from "./studio/studio.routes";
import { shareRouter } from "./studio/share.routes";
import { waitlistRouter } from "./waitlist/waitlist.routes";
import { googleFontsRouter } from "./fonts/google-fonts.routes";
import { usageRouter } from "./usage/usage.routes";
import { onboardingRouter } from "./onboarding/onboarding.routes";
import { health } from "./health";
import { metaRouter } from "./meta/meta.routes";
import { adminRouter } from "./admin/admin.routes";
import { adCheckRouter } from "./ad-check";
import { mcpDiscoveryRouter, mcpRouter } from "./mcp";
import { recoverInterruptedScans } from "./analysis/analysis.recovery";

const app = express();
const port = Number(process.env.PORT ?? 3002);

// Only the proxies we run may set the client IP: trusting every hop lets a caller pick its own
// IP with X-Forwarded-For and dodge the per-IP limits. Render's proxy is one hop; raise it behind a CDN.
app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS ?? 1));
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:3010",
      "https://narrativee.com",
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  }),
);
app.use(cookieParser());

app.all("/api/auth/*splat", toNodeHandler(auth));
app.use("/api/studio/projects", express.json({ limit: "2mb" }));
app.post(
  "/api/billing/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhook,
);
app.use(express.json());
app.use("/api/site-analyses", analysisRouter);
app.use("/api/brands", brandBrainRouter);
app.use("/api/brands", brandRouter);
app.use("/api/studio/projects", studioRouter);
app.use("/api/share", shareRouter);
app.use("/api/waitlist", waitlistRouter);
app.use("/api/fonts", googleFontsRouter);
app.use("/api/usage", usageRouter);
app.use("/api/onboarding", onboardingRouter);
app.use("/api/billing", billingRouter);
app.use("/api/meta", metaRouter);
app.use("/api/admin", adminRouter);
app.use("/api/public/ad-check", adCheckRouter);
app.use("/.well-known", mcpDiscoveryRouter);
app.use("/mcp", mcpRouter);
let recovering = false;
const recovery = setInterval(async () => {
  if (recovering) return;
  recovering = true;
  try {
    await Promise.all([
      recoverAbandoned().catch((error) =>
        console.error("Usage recovery failed", error),
      ),
      recoverInterruptedScans().catch((error) =>
        console.error("Brand scan recovery failed", error),
      ),
      stripeSetting("SECRET_KEY")
        ? retryStripeEvents().catch((error) =>
            console.error("Webhook recovery failed", error),
          )
        : Promise.resolve(),
    ]);
  } finally {
    recovering = false;
  }
}, 60_000);
recovery.unref();

app.get("/health", health);

async function start() {
  if (process.env.BILLING_ENABLED === "true")
    await verifyBillingConfiguration();
  const server = app.listen(port, () =>
    console.log(`Narrativee API running on http://localhost:${port}`),
  );
  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    clearInterval(recovery);
    const deadline = setTimeout(() => process.exit(1), 25_000);
    deadline.unref();
    server.close(() => {
      void pool.end().then(
        () => {
          clearTimeout(deadline);
          process.exit(0);
        },
        (error) => {
          console.error("Database shutdown failed", error);
          process.exit(1);
        },
      );
    });
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}
void start().catch((error) => {
  console.error(
    "API startup failed",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
