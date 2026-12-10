import Stripe from "stripe";
import {
  AccessError,
  plans,
  type PaidPlan,
  type BillingInterval,
} from "./catalog";
import {
  isHostedEnvironment,
  priceSettingName,
  stripeSetting,
  stripeVariable,
} from "./stripe-env";
export function stripeClient() {
  const key = stripeSetting("SECRET_KEY");
  if (!key)
    throw new AccessError(
      "BILLING_UNAVAILABLE",
      "Billing is not configured yet.",
      503,
    );
  // A live key on a laptop would charge real cards from local tests.
  if (!isHostedEnvironment() && !key.startsWith("sk_test_"))
    throw new AccessError(
      "BILLING_UNAVAILABLE",
      `Local development needs a Stripe test key (sk_test_…) in ${stripeVariable("SECRET_KEY")}.`,
      503,
    );
  return new Stripe(key, {
    maxNetworkRetries: 2,
    timeout: 20_000,
  });
}
export function priceId(plan: PaidPlan, interval: BillingInterval) {
  const id = stripeSetting(priceSettingName(plan, interval));
  if (!id?.startsWith("price_"))
    throw new AccessError(
      "BILLING_UNAVAILABLE",
      "This billing option is not configured yet.",
      503,
    );
  return id;
}
export function planForPrice(id: string) {
  for (const plan of ["starter", "pro"] as const)
    for (const interval of ["monthly", "yearly"] as const)
      if (id === stripeSetting(priceSettingName(plan, interval)))
        return { plan, interval };
  throw new Error("Unapproved Stripe price");
}
export async function verifyPrices(stripe: Stripe) {
  const products = new Map<string, string>();
  for (const plan of ["starter", "pro"] as const)
    for (const interval of ["monthly", "yearly"] as const) {
      const price = await stripe.prices.retrieve(priceId(plan, interval));
      if (
        !price.active ||
        price.currency !== "usd" ||
        price.unit_amount !== plans[plan][interval] ||
        price.recurring?.interval !==
          (interval === "monthly" ? "month" : "year") ||
        price.recurring.interval_count !== 1 ||
        price.recurring.usage_type !== "licensed"
      )
        throw new Error(`Stripe price does not match ${plan}/${interval}`);
      const product =
        typeof price.product === "string" ? price.product : price.product.id;
      if (products.has(plan) && products.get(plan) !== product)
        throw new Error("Intervals must share the same product");
      products.set(plan, product);
    }
  if (products.get("starter") === products.get("pro"))
    throw new Error("Autopilot and Pro must be separate products");
}
export const objectId = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : value?.id;
