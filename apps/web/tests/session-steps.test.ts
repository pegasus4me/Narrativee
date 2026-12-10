import assert from "node:assert/strict";
import test from "node:test";
import { roundSession } from "../app/components/campaign-session/session-steps";
import type { CreativeRun } from "../lib/api/harness";

const base = {
  id: "run",
  activeAgent: null,
  status: "running",
  objective: "Launch",
  productName: "Superfood Gummies",
  events: [],
  sources: [],
  proposals: null,
  decisions: {},
  spentMicro: 0,
  budgetMicro: 1,
  error: null,
  directions: [{ at: "2026-12-06T10:00:00Z", text: "Test the habit angle" }],
} as unknown as CreativeRun;
const insights = [
  { kind: "desire", insight: "They want a habit they keep.", evidence: [] },
  { kind: "pain", insight: "They quit greens powders.", evidence: [] },
];
const analysis = { opportunities: [{ opportunity: "Speak to people who quit", rationale: "", sourceUrls: [] }] };
const states = (round: ReturnType<typeof roundSession>) =>
  Object.fromEntries(round.plan.map(({ id, state }) => [id, state]));

test("without a product, the round waits on the brand before anything runs", () => {
  const round = roundSession({ run: null, hasProduct: false, pendingBrief: "Test the habit angle", adCount: 0 });
  assert.deepEqual(round.items.map(({ kind }) => kind), ["you", "need"]);
  assert.equal(round.status, "waiting");
  assert.equal(states(round).customers, "waiting");
});

test("a running run shows what it found and works on the next step", () => {
  const round = roundSession({
    run: { ...base, audienceInsights: insights } as CreativeRun,
    hasProduct: true,
    pendingBrief: "",
    adCount: 0,
  });
  assert.deepEqual(
    round.items.map((item) => (item.kind === "step" ? `${item.id}:${item.state}` : item.kind)),
    ["you", "customers:done", "say", "competitors:running"],
  );
  const say = round.items[2];
  assert.equal(say?.kind === "say" && say.line.kind === "insight" && say.line.insight, "They quit greens powders.");
  assert.equal(round.status, "working");
});

test("a stopped run asks to retry at the step it stopped on", () => {
  const round = roundSession({
    run: { ...base, status: "failed", error: "Out of credits", audienceInsights: insights } as CreativeRun,
    hasProduct: true,
    pendingBrief: "",
    adCount: 0,
  });
  assert.deepEqual(round.items.at(-1), { kind: "need", key: "need-retry-run", need: { kind: "retry-run", error: "Out of credits" } });
  assert.equal(states(round).competitors, "waiting");
});

test("a finished run with its ads asks the brand to launch them", () => {
  const round = roundSession({
    run: {
      ...base,
      status: "completed",
      competitiveAnalysis: analysis,
      proposals: { summary: "", angles: [] },
      angleAds: { a: { state: "done" }, b: { state: "done" } },
    } as unknown as CreativeRun,
    hasProduct: true,
    pendingBrief: "",
    adCount: 2,
  });
  assert.deepEqual(
    round.items.map((item) => (item.kind === "step" ? item.id : item.kind === "need" ? item.need.kind : item.kind)),
    ["you", "competitors", "say", "bets", "hooks", "ads", "say", "launch"],
  );
  assert.equal(states(round).launch, "waiting");
  assert.equal(states(round).results, "todo");
});

test("a failed ad becomes a request to try again, not an error line", () => {
  const round = roundSession({
    run: {
      ...base,
      status: "completed",
      competitiveAnalysis: analysis,
      proposals: { summary: "", angles: [] },
      angleAds: { a: { state: "done" }, b: { state: "failed", error: "Not enough credits" } },
    } as unknown as CreativeRun,
    hasProduct: true,
    pendingBrief: "",
    adCount: 1,
  });
  assert.deepEqual(round.items.at(-1), { kind: "need", key: "need-retry-ads", need: { kind: "retry-ads", error: "Not enough credits" } });
});

test("a brand without customer data moves on without a customer step", () => {
  const round = roundSession({
    run: { ...base, competitiveAnalysis: analysis } as unknown as CreativeRun,
    hasProduct: true,
    pendingBrief: "",
    adCount: 0,
  });
  assert.deepEqual(
    round.items.map((item) => (item.kind === "step" ? `${item.id}:${item.state}` : item.kind)),
    ["you", "competitors:done", "say", "bets:running"],
  );
});
