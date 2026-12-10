import assert from "node:assert/strict";
import test from "node:test";
import { refusesFinishedRound } from "../src/studio/harness/steering-guard";

const run = (status: string, hasAngles: boolean) =>
  ({
    status,
    checkpoint: hasAngles ? { proposals: { summary: "", angles: [] } } : {},
  }) as Parameters<typeof refusesFinishedRound>[0];

test("a message never reopens a finished round unless the user chose to revise", () => {
  assert.equal(refusesFinishedRound(run("completed", true), undefined), true);
  assert.equal(refusesFinishedRound(run("awaiting_review", true), false), true);
  assert.equal(refusesFinishedRound(run("completed", true), true), false);
  // Rounds still working, paused or without angles keep taking directions.
  assert.equal(refusesFinishedRound(run("running", false), undefined), false);
  assert.equal(refusesFinishedRound(run("failed", false), undefined), false);
  assert.equal(refusesFinishedRound(null, undefined), false);
});

test("a run nobody picked up for ten minutes is shown as failed, so the page offers to retry", async () => {
  const { publicRun, STALLED_QUEUE_MINUTES } = await import(
    "../src/studio/harness/harness.store"
  );
  const queued = (minutesAgo: number) =>
    ({
      id: "r",
      status: "queued",
      updated_at: new Date(Date.now() - minutesAgo * 60_000),
      created_at: new Date(),
      objective: "",
      context: { product: { name: "p" } },
      checkpoint: { events: [], sources: [], pending: [], results: {} },
      decisions: {},
      steering: [],
    }) as unknown as Parameters<typeof publicRun>[0];
  assert.equal(publicRun(queued(1))?.status, "queued");
  const stalled = publicRun(queued(STALLED_QUEUE_MINUTES + 1));
  assert.equal(stalled?.status, "failed");
  assert.match(stalled?.error ?? "", /nothing picked it up/);
});
