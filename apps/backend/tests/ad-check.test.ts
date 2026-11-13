import assert from "node:assert/strict";
import test from "node:test";
import type { AdReference } from "../src/ad-references/ad-references.types";
import { keepReferencedAngles } from "../src/ad-check/ad-check.angles";
import { createDailyLimiter } from "../src/ad-check/ad-check.limits";
import { createCompetitorFinder } from "../src/ad-check/ad-check.discovery";
import { createAdCheckJobs, viewJob } from "../src/ad-check/ad-check.jobs";
import { daysLive, rankAds } from "../src/ad-check/ad-check.ranking";
import { createAdReader } from "../src/ad-check/ad-check.service";

const NOW = Date.parse("2026-11-13T12:00:00.000Z");
const ad = (id: string, startedAt: string | null, text = `Copy ${id}`): AdReference => ({
  id,
  advertiser: "Flewd",
  text,
  imageUrl: null,
  videoUrl: null,
  sourceUrl: `https://www.facebook.com/ads/library/?id=${id}`,
  active: true,
  startedAt,
});
const competitor = (metaPageId: string, name = `Brand ${metaPageId}`) => ({
  name,
  domain: null,
  metaPageId,
  type: "direct" as const,
});
const nextTick = () => new Promise((resolve) => setImmediate(resolve));

test("days live come from the start date and are refused when it is missing or in the future", () => {
  assert.equal(daysLive("2026-08-24T07:00:00.000Z", NOW), 81);
  assert.equal(daysLive(null, NOW), null);
  assert.equal(daysLive("not a date", NOW), null);
  assert.equal(daysLive("2026-12-01T00:00:00.000Z", NOW), null);
});

test("ranking groups ads sharing a text, keeps the oldest and orders by days live", () => {
  const ranked = rankAds(
    [
      ad("1", "2026-11-01T00:00:00.000Z", "Did you know?"),
      ad("2", "2026-08-01T00:00:00.000Z", "did you  know"),
      ad("3", "2026-10-01T00:00:00.000Z", "Save 50%"),
      ad("4", null, "No date"),
      ad("5", "2026-09-01T00:00:00.000Z", ""),
      ad("6", "2026-09-02T00:00:00.000Z", ""),
    ],
    NOW,
  );
  assert.deepEqual(
    ranked.map(({ id, versions }) => [id, versions]),
    [["2", 2], ["5", 1], ["6", 1], ["3", 1]],
  );
  assert.equal(ranked[0]?.daysLive, 104);
  assert.ok(ranked.every(({ sourceUrl }) => sourceUrl.includes("facebook.com/ads/library")));
});

test("angles are kept only for ads that were sent", () => {
  const kept = keepReferencedAngles(
    [
      { adId: "1", angle: "  Fear of\nchemicals " },
      { adId: "9", angle: "Invented" },
      { adId: "1", angle: "Duplicate" },
    ],
    new Set(["1", "2"]),
  );
  assert.deepEqual([...kept], [["1", "Fear of chemicals"]]);
});

test("the daily limiter caps a key and resets the next day", () => {
  let clock = NOW;
  const limiter = createDailyLimiter(2, () => clock);
  assert.equal(limiter.take("ip"), true);
  assert.equal(limiter.take("ip"), true);
  assert.equal(limiter.hasLeft("ip"), false);
  assert.equal(limiter.take("ip"), false);
  assert.equal(limiter.take("other"), true);
  clock += 86_400_000;
  assert.equal(limiter.take("ip"), true);
});

test("a reader follows the cursor, names angles, caches the page and reports a page without ads", async () => {
  let reads = 0;
  const read = createAdReader({
    now: () => NOW,
    readAdsPage: async (pageId, country, cursor) => {
      reads++;
      assert.equal(country, "US");
      if (pageId === "2") return { items: [], cursor: null };
      return cursor
        ? { items: [ad("2", "2026-08-01T00:00:00.000Z")], cursor: null }
        : { items: [ad("1", "2026-11-01T00:00:00.000Z")], cursor: "next" };
    },
    nameAngles: async (ads) => new Map([[ads[0]!.id, "Oldest angle"]]),
  });
  const report = await read(competitor("1", "Flewd"), "US");
  assert.equal(report.status, "found");
  if (report.status !== "found") return;
  assert.deepEqual(
    report.ads.map(({ id, angle }) => [id, angle]),
    [["2", "Oldest angle"], ["1", null]],
  );
  assert.equal(report.adsRead, 2);
  assert.equal(report.isPartial, false);
  assert.match(report.pageUrl, /view_all_page_id=1$/);
  await read(competitor("1", "Flewd"), "US");
  assert.equal(reads, 2);
  assert.equal((await read(competitor("2"), "US")).status, "no_ads");
});

test("a failed read is not cached and a failed angle call still returns the ranking", async () => {
  let shouldFail = true;
  const read = createAdReader({
    now: () => NOW,
    readAdsPage: async () => {
      if (shouldFail) throw new Error("provider down");
      return { items: [ad("1", "2026-11-01T00:00:00.000Z")], cursor: null };
    },
    nameAngles: async () => {
      throw new Error("model down");
    },
  });
  await assert.rejects(read(competitor("1"), "US"));
  await nextTick();
  shouldFail = false;
  const report = await read(competitor("1"), "US");
  assert.equal(report.status === "found" && report.ads[0]?.angle, null);
});

test("the finder keeps only competitors with a page, direct ones first, at most four", async () => {
  const steps: string[] = [];
  const find = createCompetitorFinder({
    firecrawl: {
      scrapeInitialHomepage: async () => ({}),
      searchInitialWeb: async () => [],
    },
    synthesizer: {
      synthesize: async () => ({}) as never,
      discoverCompetitors: async () => [
        { name: "No page", domain: null, metaPageId: null, type: "direct" },
        { name: "Sub", domain: null, metaPageId: "1", type: "substitute" },
        ...["2", "3", "4", "5"].map((id) => ({
          name: `Direct ${id}`,
          domain: null,
          metaPageId: id,
          type: "direct" as const,
        })),
      ],
    },
    searchPages: null,
  });
  const found = await find("https://acme.com", (step) => steps.push(step));
  assert.deepEqual(found.map(({ metaPageId }) => metaPageId), ["2", "3", "4", "5"]);
  assert.deepEqual(steps, ["reading_site", "finding_competitors"]);
});

test("a check runs in the background, is reused for the same site, hides ads until unlocked and fails cleanly", async () => {
  let finds = 0;
  const jobs = createAdCheckJobs({
    now: () => NOW,
    find: async (url) => {
      finds++;
      if (url.includes("broken")) throw new Error("scrape failed");
      return [competitor("1", "Flewd")];
    },
    read: async () => ({
      status: "found",
      name: "Flewd",
      pageUrl: "https://www.facebook.com/ads/library/?view_all_page_id=1",
      adsRead: 7,
      isPartial: false,
      ads: [],
    }),
  });
  const first = jobs.start("https://www.acme.com/", "US");
  assert.equal(first.isNew, true);
  await nextTick();
  await nextTick();
  assert.equal(first.job.step, "done");
  assert.deepEqual(viewJob(first.job, false), {
    id: first.job.id,
    step: "done",
    error: null,
    competitors: [{ name: "Flewd" }],
    totals: { competitors: 1, ads: 7 },
    reports: null,
  });
  assert.equal(viewJob(first.job, true).reports?.length, 1);
  const again = jobs.start("https://acme.com/shop", "US");
  assert.equal(again.isNew, false);
  assert.equal(again.job.id, first.job.id);
  assert.equal(jobs.start("https://acme.com", "GB").isNew, true);
  assert.equal(finds, 2);

  const broken = jobs.start("https://broken.example", "US").job;
  await nextTick();
  await nextTick();
  assert.equal(broken.step, "failed");
  assert.match(broken.error ?? "", /couldn't analyze/);
  assert.equal(jobs.start("https://broken.example", "US").isNew, true);
});
