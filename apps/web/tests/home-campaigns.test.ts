import assert from "node:assert/strict";
import test from "node:test";
import { buildHomeCampaignRows } from "../app/components/home/build-home-campaign-rows";
import { campaignStatus } from "../app/components/home/campaign-status";
import { buildTrendPaths } from "../app/components/home/trend-paths";
import type {
  CampaignProgress,
  StudioCampaign,
  StudioChat,
} from "../lib/api/studio";

const campaign = (id: string, extra: Partial<StudioCampaign> = {}) =>
  ({
    id,
    title: id,
    goal: null,
    context: {},
    createdAt: "2026-11-01",
    ...extra,
  }) as StudioCampaign;
const project = (id: string, campaignId: string, productId: string | null) =>
  ({ id, campaignId, productId, updatedAt: "2026-11-02" }) as StudioChat;

test("a campaign line carries the products of its files and its stage, with campaigns waiting on the brand first", () => {
  const rows = buildHomeCampaignRows(
    [
      campaign("a", {
        progress: { runStatus: "running", adsMade: 0, adsLive: 0 },
      }),
      campaign("b", {
        progress: { runStatus: "awaiting_review", adsMade: 0, adsLive: 0 },
      }),
    ],
    [
      project("p1", "a", "x"),
      project("p2", "a", "x"),
      project("p3", "a", "y"),
      project("p4", "a", "deleted"),
    ],
    [
      { id: "x", name: "Hand cream" },
      { id: "y", name: "Lip balm" },
    ],
  );
  assert.deepEqual(
    rows.map(({ id }) => id),
    ["b", "a"],
    "the campaign waiting for angles comes first",
  );
  assert.deepEqual(rows[1]?.productNames, ["Hand cream", "Lip balm"]);
  assert.equal(rows[0]?.status.stage, "ads");
  assert.equal(rows[0]?.status.needsYou, true);
  assert.equal(rows[0]?.latestRound, null);
});

test("a campaign is grouped by what it waits on: the brand first, then the strategist at work, then live ads", () => {
  const at = (
    runStatus: CampaignProgress["runStatus"],
    adsMade = 0,
    adsLive = 0,
    latestRound: CampaignProgress["latestRound"] = null,
  ) => campaignStatus({ runStatus, adsMade, adsLive, latestRound });
  const round = (
    results: NonNullable<CampaignProgress["latestRound"]>["results"],
    adsFailed = 0,
  ) => ({
    projectId: "p",
    activity: null,
    adsWaitingDays: null,
    adsFailed,
    results,
  });
  const brief = ({
    group,
    label,
    count,
    nextRoundFrom,
  }: ReturnType<typeof campaignStatus>) => [group, label, count, nextRoundFrom];
  assert.deepEqual(brief(campaignStatus(undefined)), [
    "needs",
    "Ready to start",
    null,
    null,
  ]);
  assert.deepEqual(brief(at(null)), ["needs", "Ready to start", null, null]);
  assert.deepEqual(brief(at("running")), [
    "working",
    "Researching",
    null,
    null,
  ]);
  assert.deepEqual(brief(at("failed")), [
    "needs",
    "Research failed",
    null,
    null,
  ]);
  assert.deepEqual(brief(at("stopped")), [
    "idle",
    "Research paused",
    null,
    null,
  ]);
  assert.deepEqual(brief(at("awaiting_review")), [
    "needs",
    "Pick your angles",
    null,
    null,
  ]);
  assert.deepEqual(brief(at("completed")), [
    "working",
    "Making the ads",
    null,
    null,
  ]);
  assert.deepEqual(brief(at("completed", 3)), [
    "needs",
    "ads ready to launch",
    3,
    null,
  ]);
  assert.deepEqual(
    brief(at("completed", 3, 0, { ...round(null), adsWaitingDays: 3 })),
    ["needs", "days since the ads were made: launch them on Meta", 3, null],
  );
  assert.deepEqual(brief(at("completed", 3, 0, round(null, 1))), [
    "needs",
    "ad could not be made",
    1,
    null,
  ]);
  assert.deepEqual(
    brief(
      at(
        "completed",
        3,
        2,
        round({ won: 0, lost: 0, spending: 2, isJudged: false }),
      ),
    ),
    ["live", "ads live", 2, null],
  );
  // Judged results wait on the brand's click to start the next round.
  assert.deepEqual(
    brief(
      at(
        "completed",
        3,
        2,
        round({ won: 1, lost: 1, spending: 0, isJudged: true }),
      ),
    ),
    ["needs", "Results are in", null, "p"],
  );
  assert.equal(at("completed", 3).needsYou, true);
});

test("trend lines share one axis so revenue above spend draws higher", () => {
  const paths = buildTrendPaths(
    [
      { date: "d1", spend: 10, revenue: 40 },
      { date: "d2", spend: 20, revenue: 40 },
    ],
    100,
    40,
  );
  assert.ok(paths);
  const firstY = (points: string) =>
    Number(points.split(" ")[0]?.split(",")[1]);
  assert.ok(firstY(paths.revenue) < firstY(paths.spend));
});

test("no activity or a single day draws nothing", () => {
  assert.equal(
    buildTrendPaths([{ date: "d1", spend: 0, revenue: 0 }], 100, 40),
    null,
  );
  assert.equal(
    buildTrendPaths(
      [
        { date: "d1", spend: 0, revenue: 0 },
        { date: "d2", spend: 0, revenue: 0 },
      ],
      100,
      40,
    ),
    null,
  );
});

test("summary metrics read totals and stay empty where a ratio has no base", async () => {
  const { SUMMARY_METRICS } = await import(
    "../app/components/home/performance-summary-metrics"
  );
  const read = (totals: {
    spend: number;
    purchases: number;
    purchaseValue: number;
  }) =>
    Object.fromEntries(
      SUMMARY_METRICS.map((m) => [m.id, m.read(totals, null)]),
    );

  const live = read({ spend: 100, purchases: 4, purchaseValue: 250 });
  assert.equal(live.roas, "2.5×");
  assert.equal(live["cost-per-purchase"], "25");
  assert.equal(live.purchases, "4");

  const noSales = read({ spend: 100, purchases: 0, purchaseValue: 0 });
  assert.equal(noSales["cost-per-purchase"], null);
  assert.equal(read({ spend: 0, purchases: 0, purchaseValue: 0 }).roas, null);
});

test("daily report rows map to revenue and spend trend points", async () => {
  const { toTrendPoints } = await import("../app/components/home/trend-paths");
  assert.deepEqual(
    toTrendPoints([
      { date: "2026-12-01", spend: 10, purchases: 1, purchaseValue: 30 },
    ]),
    [{ date: "2026-12-01", spend: 10, revenue: 30 }],
  );
});

test("a campaign line shows its spend, ROAS and purchases over the report window", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { default: CampaignFigures } = await import(
    "../app/components/home/CampaignFigures"
  );
  const { createElement } = await import("react");
  const { LanguageContext } = await import(
    "../app/components/providers/language-context"
  );
  const wrap = (node: React.ReactNode) =>
    createElement(
      LanguageContext.Provider,
      { value: { language: "en", setLanguage: () => {}, t: (v: string) => v } },
      node,
    );
  const html = renderToStaticMarkup(
    wrap(
      createElement(CampaignFigures, {
        totals: { spend: 200, purchases: 9, purchaseValue: 620 },
        currency: "EUR",
      }),
    ),
  );
  for (const expected of ["Spend", "ROAS", "Purchases", "3.1×", "9"])
    assert.ok(html.includes(expected), expected);
  assert.match(html, /Last 14 days/);
  // No spend yet: ROAS reads as a dash, never NaN or Infinity.
  const none = renderToStaticMarkup(
    wrap(
      createElement(CampaignFigures, {
        totals: { spend: 0, purchases: 0, purchaseValue: 0 },
        currency: "EUR",
      }),
    ),
  );
  assert.ok(none.includes("–"));
  assert.ok(!/NaN|Infinity/.test(none));
});
