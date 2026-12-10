import assert from "node:assert/strict";
import test from "node:test";
import {
  MISSING_PRODUCT_PHOTO,
  hooksToTest,
  makeAngleAds,
  type AngleAdDependencies,
} from "../src/studio/harness/make-angle-ads";
import {
  anglesNeedingAds,
  type AngleAdJob,
} from "../src/studio/harness/angle-ads.store";
import type { AngleAdStatus } from "../src/studio/harness/angle-ads.types";
import type { HarnessRun } from "../src/studio/harness/harness.store";

const angle = (id: string) => ({
  id,
  title: `Angle ${id}`,
  hook: "Hook",
  message: "Message",
  audience: "Dog owners",
  problem: "Picky eaters",
  visualDirection: "A dog eating",
  rationale: "Competitors push it",
});
const job: AngleAdJob = {
  runId: "run",
  projectId: "project",
  brandId: "brand",
  userId: "owner",
  productId: "product",
  angles: [angle("a"), angle("b")],
  candidates: [
    {
      adId: "1",
      imageUrl: "https://img/1.jpg",
      advertiser: "Open Farm",
      signal: "",
      text: "Fish bites",
    },
    {
      adId: "2",
      imageUrl: "https://img/2.jpg",
      advertiser: "Honest Kitchen",
      signal: "",
      text: "Real food",
    },
  ],
};

class OutOfCredits extends Error {}
class Refused extends Error {}

function fakes(overrides: Partial<AngleAdDependencies> = {}) {
  const statuses: [string, AngleAdStatus][] = [];
  const made: { brief: string; referenceIds: readonly string[] }[] = [];
  const deps: AngleAdDependencies = {
    setStatus: async (angleId, status) => {
      statuses.push([angleId, status]);
    },
    productPhotoIds: async () => ["photo-1", "photo-2"],
    importReference: async (url) => `imported:${url}`,
    makeAd: async (brief, generation) => {
      made.push({ brief, referenceIds: generation.referenceIds });
      return [`asset-${made.length}`];
    },
    isFinal: (error) => error instanceof Refused,
    endsJob: (error) => error instanceof OutOfCredits,
    ...overrides,
  };
  return { deps, statuses, made };
}

test("each angle becomes one ad with the product photos and one ranked competitor ad as references", async () => {
  const { deps, statuses, made } = fakes();
  assert.deepEqual(await makeAngleAds(job, deps), { made: 2, failed: 0 });
  assert.equal(made.length, 2);
  for (const { referenceIds } of made) {
    assert.deepEqual(referenceIds.slice(0, 2), ["photo-1", "photo-2"]);
    assert.match(referenceIds[2]!, /^imported:https:\/\/img\//);
  }
  assert.match(made[0]!.brief, /Angle a/);
  assert.deepEqual(
    statuses.map(([id, { state }]) => `${id}:${state}`),
    ["a:running", "a:done", "b:running", "b:done"],
  );
  // Each angle keeps the creatives its ad made, to read their results later.
  assert.deepEqual(statuses[3]?.[1], {
    state: "done",
    basedOn: ["Open Farm"],
    assetIds: ["asset-2"],
  });
});

test("an expired reference image falls back to the next ranked ad, then to none", async () => {
  const { deps, made } = fakes({
    importReference: async () => {
      throw new Error("expired");
    },
  });
  assert.deepEqual(await makeAngleAds({ ...job, angles: [angle("a")] }, deps), {
    made: 1,
    failed: 0,
  });
  assert.deepEqual(made[0]!.referenceIds, ["photo-1", "photo-2"]);
});

test("a failed ad is retried once and never stops the next one", async () => {
  let calls = 0;
  const { deps, statuses } = fakes({
    makeAd: async (brief) => {
      calls++;
      if (brief.includes("Angle a"))
        throw new Error("The team asked a question");
      return [];
    },
  });
  assert.deepEqual(await makeAngleAds(job, deps), { made: 1, failed: 1 });
  assert.equal(calls, 3);
  assert.deepEqual(statuses.at(1), [
    "a",
    { state: "failed", error: "The team asked a question" },
  ]);
});

test("a request the guard refuses is not sent again, and the next ad still runs", async () => {
  let calls = 0;
  const { deps, statuses } = fakes({
    makeAd: async (brief) => {
      calls++;
      if (brief.includes("Angle a"))
        throw new Refused("The image prompt is too long");
      return [];
    },
  });
  assert.deepEqual(await makeAngleAds(job, deps), { made: 1, failed: 1 });
  assert.equal(calls, 2);
  assert.deepEqual(statuses.at(1), [
    "a",
    { state: "failed", error: "The image prompt is too long" },
  ]);
});

test("running out of credits fails the remaining ads without trying them", async () => {
  let calls = 0;
  const { deps, statuses } = fakes({
    makeAd: async () => {
      calls++;
      throw new OutOfCredits("Not enough credits");
    },
  });
  assert.deepEqual(await makeAngleAds(job, deps), { made: 0, failed: 2 });
  assert.equal(calls, 1);
  assert.deepEqual(statuses.at(-1), [
    "b",
    { state: "failed", error: "Not enough credits" },
  ]);
});

test("without a product photo nothing is made and every ad says what to add", async () => {
  const { deps, statuses, made } = fakes({ productPhotoIds: async () => [] });
  assert.deepEqual(await makeAngleAds(job, deps), { made: 0, failed: 2 });
  assert.equal(made.length, 0);
  assert.ok(
    statuses.every(
      ([, status]) =>
        status.state === "failed" && status.error === MISSING_PRODUCT_PHOTO,
    ),
  );
});

test("only this run's approved angles without an ad are queued", () => {
  const run = {
    checkpoint: {
      proposals: {
        summary: "",
        angles: [angle("old"), angle("a"), angle("b"), angle("c")],
      },
      previousAngles: [angle("old")],
    },
    decisions: {
      old: { decision: "approved", feedback: "" },
      a: { decision: "approved", feedback: "" },
      b: { decision: "rejected", feedback: "" },
      c: { decision: "approved", feedback: "" },
    },
    angle_ads: { c: { state: "done", basedOn: [] } },
  } as unknown as Pick<HarnessRun, "checkpoint" | "decisions"> & {
    angle_ads: Record<string, AngleAdStatus>;
  };
  assert.deepEqual(
    anglesNeedingAds(run).map(({ id }) => id),
    ["a"],
  );
});

test("the guard's refusal is found behind the client's connection error", async () => {
  const { RejectedImageRequest, asRejectedImageRequest } = await import(
    "../src/usage/openai"
  );
  const refusal = new RejectedImageRequest("The image prompt is 9000 bytes");
  const wrapped = Object.assign(new Error("Connection error."), {
    cause: refusal,
  });
  assert.equal(asRejectedImageRequest(wrapped), refusal);
  assert.equal(
    asRejectedImageRequest(new Error("Connection error.")),
    undefined,
  );
});

test("an angle is tested with its best hook and its best runner-up", () => {
  const withOptions = {
    ...angle("a"),
    hook: "Used",
    hookOptions: [
      { text: "Low", score: 2 },
      { text: "Used", score: 5 },
      { text: "Runner-up", score: 4 },
    ],
  };
  assert.deepEqual(hooksToTest(withOptions), ["Used", "Runner-up"]);
  assert.deepEqual(hooksToTest(angle("a")), [angle("a").hook]);
});
