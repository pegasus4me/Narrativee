import assert from "node:assert/strict";
import test from "node:test";
import { angleAdsProgress } from "../app/components/studio/angle-ads-progress";

test("ads are counted as the server makes them", () => {
  assert.deepEqual(
    angleAdsProgress({
      a: { state: "done", basedOn: ["Open Farm"] },
      b: { state: "running" },
      c: { state: "queued" },
    }),
    { made: 1, total: 3, isMaking: true, error: null },
  );
});

test("a failed ad gives its reason once nothing else is being made", () => {
  assert.deepEqual(
    angleAdsProgress({
      a: { state: "done", basedOn: [] },
      b: { state: "failed", error: "Not enough credits" },
    }),
    { made: 1, total: 2, isMaking: false, error: "Not enough credits" },
  );
  assert.deepEqual(angleAdsProgress(undefined), {
    made: 0,
    total: 0,
    isMaking: false,
    error: null,
  });
});
