import assert from "node:assert/strict";
import test from "node:test";
import { priceSettingName, stripeSetting } from "../src/billing/stripe-env";
import { upsertEnv } from "../scripts/setup-stripe-test";

const env = {
  STRIPE_SECRET_KEY: "sk_live_x",
  STRIPE_TEST_SECRET_KEY: "sk_test_x",
  STRIPE_PRICE_PRO_YEARLY: "price_live",
  STRIPE_TEST_PRICE_PRO_YEARLY: "price_test",
};

test("production reads the live settings, everywhere else reads the test ones", () => {
  const name = priceSettingName("pro", "yearly");
  assert.equal(stripeSetting(name, { ...env, NODE_ENV: "production" }), "price_live");
  assert.equal(stripeSetting("SECRET_KEY", { ...env, RENDER: "true" }), "sk_live_x");
  assert.equal(stripeSetting(name, { ...env, NODE_ENV: "development" }), "price_test");
  assert.equal(stripeSetting("SECRET_KEY", env), "sk_test_x");
});

test("the setup script replaces its variables and keeps every other line", () => {
  assert.equal(
    upsertEnv("A=1\nSTRIPE_TEST_PRICE_PRO_YEARLY=old\n", {
      STRIPE_TEST_PRICE_PRO_YEARLY: "price_new",
      STRIPE_TEST_PORTAL_CONFIGURATION_ID: "bpc_1",
    }),
    "A=1\nSTRIPE_TEST_PRICE_PRO_YEARLY=price_new\nSTRIPE_TEST_PORTAL_CONFIGURATION_ID=bpc_1\n",
  );
});
