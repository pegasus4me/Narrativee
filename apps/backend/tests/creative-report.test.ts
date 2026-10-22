import assert from "node:assert/strict";
import test from "node:test";
import { buildPerformanceReport } from "../src/meta/creative-report";

const day = "2026-10-20";
const metrics = (spend: number, purchaseValue: number, purchases = 1) => ({
  spend,
  purchaseValue,
  purchases,
});

test("a shared ad without image breakdown is counted once in totals", () => {
  const report = buildPerformanceReport({
    since: day,
    until: day,
    links: [
      { assetId: "a", projectId: "p", adId: "1", imageHash: null },
      { assetId: "b", projectId: "p", adId: "1", imageHash: null },
    ],
    adDays: [{ adId: "1", date: day, ...metrics(300, 900, 9) }],
    imageDays: [],
    creativesPerAd: new Map([["1", 2]]),
  });
  assert.deepEqual(report.totals, metrics(300, 900, 9));
  assert.deepEqual(
    report.creatives.map((creative) => [creative.assetId, creative.shared]),
    [
      ["a", true],
      ["b", true],
    ],
  );
});

test("a multi-image ad with a breakdown splits results per creative", () => {
  const report = buildPerformanceReport({
    since: day,
    until: day,
    links: [
      { assetId: "a", projectId: "p", adId: "1", imageHash: "h1" },
      { assetId: "b", projectId: "p", adId: "1", imageHash: "h2" },
    ],
    adDays: [{ adId: "1", date: day, ...metrics(300, 900, 9) }],
    imageDays: [
      { adId: "1", imageHash: "h1", date: day, ...metrics(200, 600, 6) },
      { adId: "1", imageHash: "h2", date: day, ...metrics(80, 240, 2) },
      { adId: "1", imageHash: "other", date: day, ...metrics(20, 60, 1) },
    ],
    creativesPerAd: new Map([["1", 2]]),
  });
  assert.deepEqual(report.totals, metrics(280, 840, 8));
  assert.deepEqual(
    report.creatives.map((creative) => [
      creative.assetId,
      creative.metrics.spend,
      creative.shared,
    ]),
    [
      ["a", 200, false],
      ["b", 80, false],
    ],
  );
});

test("a creative in several ads sums them and the series has no gaps", () => {
  const report = buildPerformanceReport({
    since: "2026-10-19",
    until: "2026-10-21",
    links: [
      { assetId: "a", projectId: "p", adId: "1", imageHash: null },
      { assetId: "a", projectId: "p", adId: "2", imageHash: null },
    ],
    adDays: [
      { adId: "1", date: "2026-10-19", ...metrics(10, 30) },
      { adId: "2", date: "2026-10-21", ...metrics(5, 0, 0) },
    ],
    imageDays: [],
    creativesPerAd: new Map(),
  });
  assert.deepEqual(
    report.daily.map((point) => [point.date, point.spend]),
    [
      ["2026-10-19", 10],
      ["2026-10-20", 0],
      ["2026-10-21", 5],
    ],
  );
  assert.equal(report.creatives[0]?.ads, 2);
  assert.equal(report.creatives[0]?.metrics.spend, 15);
});
