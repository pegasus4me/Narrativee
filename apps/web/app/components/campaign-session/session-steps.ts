import type { CreativeRun } from "@/lib/api/harness";
import { angleAdsProgress } from "../studio/angle-ads-progress";

/** The strategist's plan for one round, in the order it works. */
export type PlanStepId =
  | "customers"
  | "competitors"
  | "bets"
  | "hooks"
  | "ads"
  | "launch"
  | "results"
  | "next";

/** done: finished; running: working on it now; waiting: needs the brand; todo: still ahead. */
export type PlanState = "done" | "running" | "waiting" | "todo";

export interface PlanStep {
  readonly id: PlanStepId;
  readonly label: string;
  readonly state: PlanState;
}

/** Something only the brand can do; the round waits on it. */
export type SessionNeed =
  | { readonly kind: "product" }
  | { readonly kind: "start" }
  | { readonly kind: "retry-run"; readonly error: string | null }
  | { readonly kind: "retry-ads"; readonly error: string }
  | { readonly kind: "launch"; readonly adCount: number }
  | {
      readonly kind: "next-round";
      readonly won: number;
      readonly lost: number;
    };

/** A line the strategist says between steps, built from what the step found. */
export type StrategistLine =
  | { readonly kind: "insight"; readonly insight: string }
  | { readonly kind: "opening"; readonly opening: string }
  | { readonly kind: "ads"; readonly adCount: number };

/** One entry of a round's feed, in the order it happened. */
export type SessionItem =
  | { readonly kind: "you"; readonly key: string; readonly text: string }
  | {
      readonly kind: "say";
      readonly key: string;
      readonly line: StrategistLine;
    }
  | {
      readonly kind: "step";
      readonly key: string;
      readonly id: PlanStepId;
      readonly state: "done" | "running";
    }
  | { readonly kind: "need"; readonly key: string; readonly need: SessionNeed };

export interface RoundInput {
  readonly run: CreativeRun | null;
  readonly hasProduct: boolean;
  readonly pendingBrief: string;
  /** Ads in the creative's library, including ones made by hand in the Studio. */
  readonly adCount: number;
  /** False for an earlier round: its next round already exists. */
  readonly isLatest?: boolean;
}

export interface Round {
  readonly items: SessionItem[];
  readonly plan: PlanStep[];
  /** What the round waits on the brand for, if anything. */
  readonly need: SessionNeed | null;
  /** What the round is doing now, for the header and the sidebar. */
  readonly status: "working" | "waiting" | "done" | "idle";
}

const PLAN_LABELS: Readonly<Record<PlanStepId, string>> = {
  customers: "Read your customers",
  competitors: "Study competitor ads",
  bets: "Place bets",
  hooks: "Write and score hooks",
  ads: "Make the ads",
  launch: "Launch on Meta",
  results: "Watch results",
  next: "Plan the next round",
};

const PRIORITY_KINDS = new Set(["pain", "objection"]);

/** The insight worth saying first: a pain or objection, else the first one. */
function leadInsight(run: CreativeRun): string | null {
  const insights = run.audienceInsights ?? [];
  return (
    (insights.find(({ kind }) => PRIORITY_KINDS.has(kind)) ?? insights[0])
      ?.insight ?? null
  );
}

/**
 * A round as the brand watches it: the brief, each finished step with what the strategist
 * made of it, the step in progress, and what waits on the brand, plus the plan that tracks them.
 */
export function roundSession({
  run,
  hasProduct,
  pendingBrief,
  adCount,
  isLatest = true,
}: RoundInput): Round {
  const items: SessionItem[] = [];
  const states = new Map<PlanStepId, PlanState>();
  const directions = run?.directions ?? [];
  directions.forEach(({ text }, index) =>
    items.push({ kind: "you", key: `you-${index}`, text }),
  );
  if (!directions.length && pendingBrief)
    items.push({ kind: "you", key: "you-brief", text: pendingBrief });

  const plan = (): PlanStep[] =>
    (Object.keys(PLAN_LABELS) as PlanStepId[]).map((id) => ({
      id,
      label: PLAN_LABELS[id],
      state: states.get(id) ?? "todo",
    }));
  const need = (value: SessionNeed, step: PlanStepId): Round => {
    items.push({ kind: "need", key: `need-${value.kind}`, need: value });
    states.set(step, "waiting");
    return { items, plan: plan(), need: value, status: "waiting" };
  };

  if (!run) {
    if (!hasProduct) return need({ kind: "product" }, "customers");
    if (!pendingBrief) return need({ kind: "start" }, "customers");
    items.push({
      kind: "step",
      key: "step-customers",
      id: "customers",
      state: "running",
    });
    states.set("customers", "running");
    return { items, plan: plan(), need: null, status: "working" };
  }

  const isActive = run.status === "queued" || run.status === "running";
  const isHalted = run.status === "stopped" || run.status === "failed";
  const insight = leadInsight(run);
  const opening =
    run.competitiveAnalysis?.opportunities[0]?.opportunity ?? null;
  const insightLine: StrategistLine | null = insight
    ? { kind: "insight", insight }
    : null;
  const openingLine: StrategistLine | null = opening
    ? { kind: "opening", opening }
    : null;
  const research: ReadonlyArray<
    readonly [PlanStepId, boolean, StrategistLine | null]
  > = [
    // A run without customer data, or from before the audience step, has no customer step.
    // Research may move past it without one when the brand has no customer data yet.
    ...(insight || ((isActive || isHalted) && !run.competitiveAnalysis)
      ? [["customers", Boolean(insight), insightLine] as const]
      : []),
    ["competitors", Boolean(run.competitiveAnalysis), openingLine],
    ["bets", Boolean(run.proposals), null],
    ["hooks", Boolean(run.proposals), null],
  ];
  for (const [id, isDone, line] of research) {
    if (!isDone) {
      if (isHalted) return need({ kind: "retry-run", error: run.error }, id);
      items.push({ kind: "step", key: `step-${id}`, id, state: "running" });
      states.set(id, "running");
      return { items, plan: plan(), need: null, status: "working" };
    }
    items.push({ kind: "step", key: `step-${id}`, id, state: "done" });
    states.set(id, "done");
    if (line) items.push({ kind: "say", key: `say-${id}`, line });
  }

  const ads = angleAdsProgress(run.angleAds);
  if (ads.isMaking) {
    items.push({ kind: "step", key: "step-ads", id: "ads", state: "running" });
    states.set("ads", "running");
    return { items, plan: plan(), need: null, status: "working" };
  }
  if (ads.error) return need({ kind: "retry-ads", error: ads.error }, "ads");
  if (!adCount) return { items, plan: plan(), need: null, status: "idle" };
  items.push({ kind: "step", key: "step-ads", id: "ads", state: "done" });
  states.set("ads", "done");
  items.push({ kind: "say", key: "say-ads", line: { kind: "ads", adCount } });
  const launched = (run.roundResults?.angles ?? []).filter(
    ({ verdict }) => verdict !== "not_launched",
  );
  if (!launched.length) return need({ kind: "launch", adCount }, "launch");
  states.set("launch", "done");
  // The round is over once every live ad has spent enough to be judged.
  const isJudged = launched.every(({ verdict }) => verdict !== "too_early");
  items.push({
    kind: "step",
    key: "step-results",
    id: "results",
    state: "done",
  });
  states.set("results", isJudged ? "done" : "running");
  if (isJudged && isLatest) {
    const count = (verdict: string) =>
      launched.filter((angle) => angle.verdict === verdict).length;
    return need(
      { kind: "next-round", won: count("winning"), lost: count("losing") },
      "next",
    );
  }
  return {
    items,
    plan: plan(),
    need: null,
    status: isJudged ? "done" : "working",
  };
}
