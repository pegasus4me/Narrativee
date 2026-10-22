import assert from "node:assert/strict";
import test from "node:test";
import {
  campaignAdCopySchema,
  campaignPlanSchema,
} from "../src/studio/campaign/campaign.schema";

const adCopy = {
  primaryText: "91 vitamines, minéraux et nutriments dans une seule cuillère.",
  headline: "Vos greens, réglés avant le café",
  callToAction: "SHOP_NOW",
} as const;

const creative = {
  name: "Variante 1/3",
  concept: "The pack and one scoop on a black counter.",
  copy: ["91 nutriments"],
  imagePrompt: "A Daily Greens pack and one scoop on a black kitchen counter.",
  referenceIds: [],
};

test("Meta ad copy keeps the headline short enough for the feed", () => {
  assert.equal(campaignAdCopySchema.safeParse(adCopy).success, true);
  assert.equal(
    campaignAdCopySchema.safeParse({ ...adCopy, headline: "x".repeat(41) })
      .success,
    false,
  );
  assert.equal(
    campaignAdCopySchema.safeParse({ ...adCopy, callToAction: "BUY" }).success,
    false,
  );
});

test("plans carry ad copy, and older saved plans without it still load", () => {
  const plan = (extra: object) => ({
    renderMode: "image",
    clarifyingQuestion: null,
    creatives: [{ ...creative, ...extra }],
  });
  assert.deepEqual(
    campaignPlanSchema.parse(plan({ adCopy })).creatives?.[0]?.adCopy,
    adCopy,
  );
  assert.equal(campaignPlanSchema.safeParse(plan({})).success, true);
});
