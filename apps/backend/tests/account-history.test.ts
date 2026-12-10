import assert from "node:assert/strict";
import test from "node:test";
import { accountHistory } from "../src/meta/account-history";
import type { AdTotal, MetaAd } from "../src/meta/meta-ads";

const period = { since: "2025-12-07", until: "2026-12-07" };

const total = (
  adId: string,
  spend: number,
  purchaseValue: number,
  purchases: number,
  extra: Partial<AdTotal> = {},
): AdTotal => ({
  adId,
  currency: "USD",
  spend,
  impressions: 10_000,
  linkClicks: 100,
  videoViews: 0,
  purchases,
  purchaseValue,
  ...extra,
});

const ad = (id: string, format: MetaAd["format"] = "image"): MetaAd => ({
  id,
  name: `Ad ${id}`,
  accountId: "act_1",
  thumbnailUrl: null,
  imageHashes: [],
  urlTags: "",
  format,
  body: `Copy of ${id}`,
  headline: "",
});

test("winners and losers are judged against the account's own ROAS, after enough spend", () => {
  const history = accountHistory(
    period,
    [
      total("1", 1000, 4000, 40, { videoViews: 3000 }), // ROAS 4: winner
      total("2", 1000, 500, 5), // ROAS 0.5: loser
      total("3", 1000, 2000, 20), // average: neither
      total("4", 30, 300, 3), // great but under the spend to judge
      total("5", 0, 0, 0), // never spent
    ],
    [ad("1", "video"), ad("2"), ad("3"), ad("4")],
  );
  assert.equal(history.ads, 4);
  assert.equal(history.judgedBy, "roas");
  assert.equal(history.roas, 2.24);
  // Twice the cost per purchase (3030 / 68 ≈ 44.6), above the $50 floor; ad 4's $30 is under it.
  assert.equal(history.minSpendToJudge, 89);
  assert.deepEqual(
    history.winners.map(({ adId }) => adId),
    ["1"],
  );
  assert.deepEqual(
    history.losers.map(({ adId }) => adId),
    ["2"],
  );
  assert.equal(history.winners[0]?.hookRate, 0.3);
  assert.equal(history.winners[0]?.body, "Copy of 1");
  assert.equal(history.losers[0]?.hookRate, null);
  assert.deepEqual(
    history.formats.map(({ format, ads }) => [format, ads]),
    [
      ["image", 3],
      ["video", 1],
    ],
  );
});

test("an account that tracks no purchases is judged on link clicks", () => {
  const history = accountHistory(
    period,
    [
      total("1", 200, 0, 0, { linkClicks: 300 }),
      total("2", 200, 0, 0, { linkClicks: 20 }),
    ],
    [ad("1"), ad("2")],
  );
  assert.equal(history.judgedBy, "linkCtr");
  assert.equal(history.roas, 0);
  assert.deepEqual(
    history.winners.map(({ adId }) => adId),
    ["1"],
  );
  assert.deepEqual(
    history.losers.map(({ adId }) => adId),
    ["2"],
  );
});
