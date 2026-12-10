import assert from "node:assert/strict";
import test from "node:test";
import { judgeAngles } from "../src/studio/harness/angle-results";
import { nextRoundBrief } from "../src/studio/harness/next-round";

const done = (assetIds?: string[]) => ({
  state: "done" as const,
  basedOn: [],
  ...(assetIds ? { assetIds } : {}),
});
const metrics = (spend: number, purchaseValue: number, purchases = 1) => ({
  spend,
  purchaseValue,
  purchases,
});

test("each angle is judged on its creatives' results against the account's average, after enough spend", () => {
  const results = judgeAngles(
    ["win", "lose", "flat", "early", "none", "old", "failed"],
    {
      win: done(["a1", "a2"]),
      lose: done(["b"]),
      flat: done(["c"]),
      early: done(["d"]),
      none: done(["e"]),
      old: done(),
      failed: { state: "failed", error: "x" },
    },
    new Map([
      ["a1", metrics(100, 300)],
      ["a2", metrics(100, 300)], // 600 / 200 = ROAS 3 vs average 2
      ["b", metrics(200, 100)], // ROAS 0.5
      ["c", metrics(200, 400)], // ROAS 2
      ["d", metrics(40, 400)], // great, but under the spend to judge
    ]),
    { roas: 2, minSpendToJudge: 89 },
  );
  assert.deepEqual(
    results.map(({ angleId, verdict }) => [angleId, verdict]),
    [
      ["win", "winning"],
      ["lose", "losing"],
      ["flat", "flat"],
      ["early", "too_early"],
      ["none", "not_launched"],
      ["old", "not_launched"],
      ["failed", "not_launched"],
    ],
  );
  assert.deepEqual(results[0], {
    angleId: "win",
    verdict: "winning",
    spend: 200,
    purchases: 2,
    roas: 3,
  });
});

test("without an account average, an ad that spent enough is shown but not judged", () => {
  const [result] = judgeAngles(
    ["a"],
    { a: done(["x"]) },
    new Map([["x", metrics(60, 0, 0)]]),
    null,
  );
  assert.equal(result?.verdict, "unjudged");
  assert.equal(result?.roas, 0);
});

test("the next round's brief builds on winners with their next hook and drops losers, once every live ad is judged", () => {
  const angles = [
    {
      id: "w",
      title: "Picky eaters",
      hook: "Finally eats",
      hookOptions: [
        { text: "Finally eats", score: 5 },
        { text: "The bowl is empty", score: 4 },
      ],
    },
    { id: "l", title: "Vet approved", hook: "Vets say", hookOptions: [] },
    { id: "f", title: "Training treats", hook: "Small bites", hookOptions: [] },
    { id: "n", title: "Never launched", hook: "x", hookOptions: [] },
  ];
  const result = (
    angleId: string,
    verdict: Parameters<typeof nextRoundBrief>[1][number]["verdict"],
  ) => ({ angleId, verdict, spend: 100, purchases: 1, roas: 1 });
  const brief = nextRoundBrief(
    angles,
    [
      result("w", "winning"),
      result("l", "losing"),
      result("f", "flat"),
      result("n", "not_launched"),
    ],
    2.1,
  );
  assert.ok(brief);
  assert.match(brief, /Build on "Picky eaters".*"The bowl is empty"/);
  assert.match(
    brief,
    /Push "Training treats" only with a clearly different hook/,
  );
  assert.match(brief, /Drop "Vet approved"/);
  assert.match(brief, /Change one thing per ad/);
  assert.doesNotMatch(brief, /Never launched/);
  assert.match(brief, /ROAS above the account's 2\.1×/);
  assert.equal(
    nextRoundBrief(
      angles,
      [result("w", "winning"), result("l", "too_early")],
      2,
    ),
    null,
  );
  assert.equal(nextRoundBrief(angles, [result("n", "not_launched")], 2), null);
});
