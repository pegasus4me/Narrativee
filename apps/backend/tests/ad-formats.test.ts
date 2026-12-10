import assert from "node:assert/strict";
import test from "node:test";
import { buildAngleCreativeBrief } from "../src/studio/harness/angle-ad-brief";

const angle = {
  id: "a",
  title: "Picky eaters",
  hook: "She finally finished the bowl",
  message: "Even picky dogs eat it",
  audience: "Owners of picky dogs",
  problem: "The dog refuses kibble",
  visualDirection: "Review card over the bag",
  rationale: "Buyers say it is the only food their dog eats",
};

test("the brief builds the format the strategist chose, quoting real buyer words on a review card", () => {
  const brief = buildAngleCreativeBrief({
    ...angle,
    format: "review_card",
    signals: [
      { kind: "trend", detail: "+150%" },
      {
        kind: "voice",
        detail:
          "I have an extremely picky MaltiPoo and this is the only dog food she will eat.",
      },
    ],
  });
  assert.match(brief, /Ad format: Review card\. Layout: a real buyer's words/);
  assert.match(
    brief,
    /Buyer words to quote: "I have an extremely picky MaltiPoo/,
  );
  assert.doesNotMatch(brief, /Required composition/);
});

test("an angle from before formats were chosen keeps a rotating composition", () => {
  const brief = buildAngleCreativeBrief(angle);
  assert.match(brief, /Required composition: /);
  assert.doesNotMatch(brief, /Ad format:/);
});
