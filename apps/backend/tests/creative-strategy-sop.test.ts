import assert from "node:assert/strict";
import test from "node:test";
import { STATIC_AD_FORMAT_IDS } from "../src/studio/harness/ad-formats";
import { buildCreativeSpecialistPrompt } from "../src/studio/harness/creative-specialist.prompt";
import {
  BELIEF_JOBS,
  CREATIVE_STRATEGY_SOP,
  ITERATION_SOP,
  MISSING_BELIEF_IDS,
  missingBelief,
} from "../src/studio/harness/creative-strategy-sop";

test("every format the method recommends exists", () => {
  for (const format of BELIEF_JOBS.flatMap(({ formats }) => formats))
    assert.ok(
      (STATIC_AD_FORMAT_IDS as readonly string[]).includes(format),
      format,
    );
});

test("the specialist is trained on the missing belief and on iterating one change at a time", () => {
  const prompt = buildCreativeSpecialistPrompt("{}");
  assert.ok(prompt.includes(CREATIVE_STRATEGY_SOP));
  assert.ok(prompt.includes(ITERATION_SOP));
  assert.match(prompt, /missing belief/);
  assert.match(prompt, /changing one thing per ad/);
});

test("each angle's missing belief maps to one doubt and an ad job", () => {
  const ids = BELIEF_JOBS.map(({ id }) => id);
  assert.deepEqual(ids, [...MISSING_BELIEF_IDS]);
  assert.equal(missingBelief("tried_before")?.doubt, "I've tried this before");
  assert.equal(missingBelief(undefined), null);
});
