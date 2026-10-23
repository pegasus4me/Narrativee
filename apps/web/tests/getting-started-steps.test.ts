import assert from "node:assert/strict";
import test from "node:test";
import { buildGettingStartedSteps } from "../app/components/home/getting-started-steps";

test("a brand new user sees every step undone, ending with Meta", () => {
  const steps = buildGettingStartedSteps({
    hasBrandBrain: false,
    firstCampaignId: null,
    creativeCount: 0,
    meta: "disconnected",
  });
  assert.deepEqual(
    steps.map((step) => [step.id, step.isDone]),
    [
      ["brand_brain", false],
      ["campaign", false],
      ["creative", false],
      ["meta", false],
    ],
  );
  // Without a campaign, "create a creative" must open the campaign dialog instead of a dead link.
  assert.deepEqual(steps[2]!.action, { kind: "create_campaign" });
});

test("progress follows real data and the creative step links to the campaign", () => {
  const steps = buildGettingStartedSteps({
    hasBrandBrain: true,
    firstCampaignId: "c1",
    creativeCount: 0,
    meta: "needs_account",
  });
  assert.deepEqual(
    steps.map((step) => step.isDone),
    [true, true, false, false],
  );
  assert.deepEqual(steps[2]!.action, {
    kind: "link",
    href: "/workspace/campaigns/c1",
  });
  assert.equal(steps[3]!.title, "Choose your Meta ad account");
});

test("the Meta step is hidden when Meta is not configured on the server", () => {
  const steps = buildGettingStartedSteps({
    hasBrandBrain: true,
    firstCampaignId: "c1",
    creativeCount: 3,
    meta: "unavailable",
  });
  assert.equal(steps.length, 3);
  assert.ok(steps.every((step) => step.isDone));
});
