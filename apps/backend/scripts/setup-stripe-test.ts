import "dotenv/config";
import { readFile, writeFile } from "node:fs/promises";
import { stripeClient } from "../src/billing/stripe";
import { plans } from "../src/billing/catalog";
import {
  isHostedEnvironment,
  priceSettingName,
  stripeVariable,
} from "../src/billing/stripe-env";

const ENV_FILE = ".env";

/** Sets each variable in the env file, replacing its line or appending it; other lines stay as they are. */
export function upsertEnv(
  text: string,
  settings: Readonly<Record<string, string>>,
): string {
  const lines = text.split("\n");
  for (const [key, value] of Object.entries(settings)) {
    const line = `${key}=${value}`;
    const index = lines.findIndex((existing) => existing.startsWith(`${key}=`));
    if (index >= 0) lines[index] = line;
    else lines.splice(lines.at(-1) === "" ? -1 : lines.length, 0, line);
  }
  return lines.join("\n");
}

/**
 * Creates the test-mode products, prices and billing portal for local development and writes
 * their IDs to the STRIPE_TEST_* variables in .env. Reads STRIPE_TEST_SECRET_KEY; live keys are refused.
 */
async function main() {
  if (isHostedEnvironment())
    throw new Error("Run the test setup on a laptop, not in production.");
  // stripeClient reads STRIPE_TEST_SECRET_KEY here and refuses anything but a test key.
  const stripe = stripeClient();
  const settings: Record<string, string> = {};
  for (const plan of ["starter", "pro"] as const) {
    const product = await stripe.products.create(
      {
        name: `Narrativee ${plans[plan].name}`,
        metadata: { narrativee_plan: plan },
      },
      { idempotencyKey: `narrativee-product-${plan}-${plans[plan].name}` },
    );
    for (const interval of ["monthly", "yearly"] as const) {
      const price = await stripe.prices.create(
        {
          product: product.id,
          currency: "usd",
          unit_amount: plans[plan][interval],
          recurring: { interval: interval === "monthly" ? "month" : "year" },
          metadata: { narrativee_plan: plan, narrativee_interval: interval },
        },
        // The amount is in the key, so a price change creates a new price instead of reusing the old one.
        {
          idempotencyKey: `narrativee-price-${plan}-${interval}-${plans[plan][interval]}`,
        },
      );
      settings[stripeVariable(priceSettingName(plan, interval))] = price.id;
    }
  }
  const configurations = await stripe.billingPortal.configurations.list({
    limit: 100,
  });
  const existing = configurations.data.find(
    (c) => c.metadata?.narrativee_policy === "v1",
  );
  const portal =
    existing ??
    (await stripe.billingPortal.configurations.create({
      metadata: { narrativee_policy: "v1" },
      business_profile: { headline: "Manage your Narrativee subscription" },
      features: {
        invoice_history: { enabled: true },
        payment_method_update: { enabled: true },
        subscription_cancel: { enabled: true, mode: "at_period_end" },
        subscription_update: { enabled: false },
      },
    }));
  settings[stripeVariable("PORTAL_CONFIGURATION_ID")] = portal.id;
  await writeFile(
    ENV_FILE,
    upsertEnv(await readFile(ENV_FILE, "utf8").catch(() => ""), settings),
    { mode: 0o600 },
  );
  console.log(
    `Test products, four prices and portal are ready. Saved to ${ENV_FILE}: ${Object.keys(settings).join(", ")}.`,
  );
}
if (require.main === module) void main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Test setup failed");
  process.exitCode = 1;
});
