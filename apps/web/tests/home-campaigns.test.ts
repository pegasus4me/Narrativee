import assert from "node:assert/strict";
import test from "node:test";
import { buildHomeCampaignRows } from "../app/components/home/build-home-campaign-rows";
import { buildTrendPaths } from "../app/components/home/trend-paths";
import type { StudioCampaign, StudioChat } from "../lib/api/studio";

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

test("a campaign line carries its goal label, markets and the products of its files", () => {
  const [row] = buildHomeCampaignRows(
    [campaign("a", { goal: "sales", context: { markets: ["FR", "DE"] } })],
    [project("p1", "a", "x"), project("p2", "a", "x"), project("p3", "a", "y")],
    [
      { id: "x", name: "Hand cream" },
      { id: "y", name: "Lip balm" },
    ],
  );
  assert.equal(row?.goalLabel, "Sell more");
  assert.deepEqual(row?.markets, ["FR", "DE"]);
  assert.deepEqual(row?.productNames, ["Hand cream", "Lip balm"]);
});

test("a campaign with no goal, market or product reads as empty, not broken", () => {
  const [row] = buildHomeCampaignRows(
    [campaign("a")],
    [project("p1", "a", null), project("p2", "a", "deleted")],
    [],
  );
  assert.equal(row?.goalLabel, null);
  assert.deepEqual(row?.markets, []);
  assert.deepEqual(row?.productNames, []);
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
