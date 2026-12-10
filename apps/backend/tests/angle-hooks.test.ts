import assert from "node:assert/strict";
import test from "node:test";
import { bestHook, withBestHooks } from "../src/studio/harness/angle-hooks";

const options = [
  { text: "Just beef. Really.", score: 5, reason: "One-word proof, buyers' words." },
  { text: "Read the label", score: 5, reason: "Specific, but needs the visual." },
  { text: "New Beef Recipe", score: 2, reason: "Only announces the product." },
];

test("the ad uses the best-scored hook, keeping the model's pick on a tie", () => {
  assert.equal(bestHook(options, "Read the label"), "Read the label");
  assert.equal(bestHook(options, "New Beef Recipe"), "Just beef. Really.");
  assert.equal(bestHook(options, "something else"), "Just beef. Really.");
});

test("a draft's hooks are replaced by their best option; angles without options are left to validation", () => {
  const draft = withBestHooks({
    summary: "s",
    angles: [{ id: "a", hook: "New Beef Recipe", hookOptions: options }, { id: "b", hook: "Kept" }],
  }) as { angles: { hook: string }[] };
  assert.deepEqual(draft.angles.map(({ hook }) => hook), ["Just beef. Really.", "Kept"]);
});
