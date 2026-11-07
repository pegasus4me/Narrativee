import assert from "node:assert/strict";
import test from "node:test";
import {
  campaignContextSchema,
  campaignContextObjective,
} from "../src/studio/campaign-context";

test("campaign details are optional but reject incomplete dates and unqualified discounts", () => {
  assert.deepEqual(campaignContextSchema.parse({}), {});
  for (const value of [
    { startDate: "2026-10-01" },
    { startDate: "2026-12-31", endDate: "2026-10-01" },
    { startDate: "2026-02-30", endDate: "2026-03-01" },
    { markets: ["France"] },
    { markets: [] },
    { markets: ["FR", "FR"] },
    { offer: "regular_price", discountPercent: 20 },
    { offer: "promotion", discountPercent: 100 },
    { offer: "promotion", discountPercent: 2.5 },
    { platforms: [] },
    { platforms: ["facebook", "facebook"] },
    { platforms: ["youtube"] },
    { platforms: ["tiktok"] },
    { platforms: ["facebook", "tiktok"] },
    { format: "video" },
  ])
    assert.equal(campaignContextSchema.safeParse(value).success, false);
});

test("selected platforms and supported creative format reach the research objective", () => {
  const delivery = {
    platforms: ["facebook"],
    format: "image",
  };
  const context = campaignContextSchema.parse(delivery);
  assert.deepEqual(context, delivery);
  const objective = campaignContextObjective(context);
  assert.match(objective, /Distribution platform: facebook/);
  assert.match(objective, /Meta Ad Library only for competitor-ad research/);
  assert.match(
    objective,
    /do not use TikTok or other platforms as ad evidence/,
  );
  assert.match(objective, /Creative format: static image/);
  assert.match(objective, /not video scripts/);
});

test("a single legacy market becomes the markets list", () => {
  assert.deepEqual(campaignContextSchema.parse({ market: "FR" }), {
    markets: ["FR"],
  });
  assert.deepEqual(
    campaignContextSchema.parse({ market: "FR", markets: ["DE"] }),
    { markets: ["DE"] },
  );
});

test("the harness receives explicit campaign details without inventing missing offers", () => {
  const context = campaignContextSchema.parse({
    markets: ["FR"],
    startDate: "2026-10-01",
    endDate: "2026-12-31",
    offer: "promotion",
    discountPercent: 20,
  });
  assert.equal(
    campaignContextObjective(context),
    "Target market: France (FR). Campaign period: 2026-10-01 to 2026-12-31. Offer: 20% discount.",
  );
  assert.equal(
    campaignContextObjective({ markets: ["FR", "DE"] }),
    "Target markets: France (FR), Germany (DE).",
  );
  assert.equal(campaignContextObjective({}), "");
  assert.match(
    campaignContextObjective({ offer: "promotion" }),
    /Do not invent a discount/,
  );
});
