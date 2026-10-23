import assert from "node:assert/strict";
import test from "node:test";
import { sortByRecentActivity } from "../lib/sort-by-recent-activity";
import type { StudioCampaign, StudioChat } from "../lib/api/studio";

const campaign = (id: string, createdAt: string) =>
  ({ id, createdAt, title: id }) as StudioCampaign;
const project = (id: string, campaignId: string | null, updatedAt: string) =>
  ({ id, campaignId, updatedAt, title: id }) as StudioChat;

test("a campaign with a recently edited project moves above newer campaigns", () => {
  const { campaigns, projects } = sortByRecentActivity(
    [campaign("new", "2026-10-20"), campaign("old", "2026-10-01")],
    [
      project("a", "old", "2026-10-05"),
      project("b", "old", "2026-10-22"),
      project("c", null, "2026-10-23"),
    ],
  );
  assert.deepEqual(
    campaigns.map((item) => item.id),
    ["old", "new"],
  );
  assert.deepEqual(
    projects.map((item) => item.id),
    ["c", "b", "a"],
  );
});
