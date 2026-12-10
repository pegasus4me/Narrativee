import type { BillingInterval, PaidPlan } from "./catalog";

/** A Stripe setting, without its STRIPE_ or STRIPE_TEST_ prefix. */
export type StripeSettingName =
  | "SECRET_KEY"
  | "WEBHOOK_SECRET"
  | "PORTAL_CONFIGURATION_ID"
  | `PRICE_${Uppercase<PaidPlan>}_${Uppercase<BillingInterval>}`;

/** Same rule as the database pool in `auth/auth.ts`: hosted environments are production. */
export function isHostedEnvironment(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV === "production" || env.RENDER === "true";
}

/** The environment variable a setting is read from: STRIPE_* when hosted, STRIPE_TEST_* everywhere else. */
export function stripeVariable(
  name: StripeSettingName,
  env: NodeJS.ProcessEnv = process.env,
): string {
  return isHostedEnvironment(env) ? `STRIPE_${name}` : `STRIPE_TEST_${name}`;
}

/**
 * A Stripe setting for where the API runs: the live values in production, the test-mode
 * ones on a laptop or in tests, so a local run never charges real cards.
 */
export function stripeSetting(
  name: StripeSettingName,
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  return env[stripeVariable(name, env)];
}

/** The variable holding a plan's price. */
export function priceSettingName(
  plan: PaidPlan,
  interval: BillingInterval,
): StripeSettingName {
  return `PRICE_${plan.toUpperCase() as Uppercase<PaidPlan>}_${interval.toUpperCase() as Uppercase<BillingInterval>}`;
}
