import assert from "node:assert/strict";
import test from "node:test";
import {
  joinOnboardingExpectations,
  splitOnboardingExpectations,
} from "../lib/onboarding-goals";

test("selected onboarding goals round-trip with custom notes and support changing selections", () => {
  const value = joinOnboardingExpectations(
    ["Grow my brand", "Save time creating content"],
    "Keep the product photography natural.\nAvoid unrealistic claims.",
  );
  const saved = splitOnboardingExpectations(value);
  assert.deepEqual(saved.goals, [
    "Grow my brand",
    "Save time creating content",
  ]);
  assert.equal(
    saved.details,
    "Keep the product photography natural.\nAvoid unrealistic claims.",
  );
  assert.equal(
    joinOnboardingExpectations(["Explore fresh creative ideas"], saved.details),
    "Explore fresh creative ideas\n\nKeep the product photography natural.\nAvoid unrealistic claims.",
  );
  assert.deepEqual(
    splitOnboardingExpectations("Existing free-form expectations"),
    { goals: [], details: "Existing free-form expectations" },
  );
  assert.equal(
    joinOnboardingExpectations(["Grow my brand"], ""),
    "Grow my brand",
  );
});
