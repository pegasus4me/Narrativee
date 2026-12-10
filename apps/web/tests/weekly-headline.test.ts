import assert from "node:assert/strict";
import test from "node:test";
import type { TimelineEvent } from "../lib/api/brand-brain";
import { buildWeeklyHeadline } from "../app/components/home/weekly-headline";

const NOW = new Date("2026-12-03T12:00:00Z");
const RECENT = "2026-12-02T09:00:00Z";
const OLD = "2026-11-01T09:00:00Z";

const trend = (at: string): TimelineEvent => ({
  type: "trend", id: `t-${at}`, at, term: "shoes", query: "easy-on sneakers", growth: 200, isBreakout: false, why: "", url: "",
});
const ads = (at: string, count: number): TimelineEvent => ({
  type: "competitor-ads", id: `a-${at}`, at, competitor: "Rival", count, text: "", url: "",
});

const sentence = (segments: readonly { text: string }[]): string => segments.map(({ text }) => text).join("");
const strong = (segments: readonly { text: string; isStrong: boolean }[]): string[] =>
  segments.filter(({ isStrong }) => isStrong).map(({ text }) => text);

test("this week's findings and ready tests make the headline, with the numbers strong", () => {
  const segments = buildWeeklyHeadline({
    events: [ads(RECENT, 2), ads(RECENT, 1), trend(RECENT), trend(OLD)],
    proposalCount: 1,
    language: "en",
    now: NOW,
  });
  assert.equal(sentence(segments), "This week we spotted 3 new competitor ads and 1 rising search. Your strategist has 1 test ready.");
  assert.deepEqual(strong(segments), ["3 new competitor ads", "1 rising search", "1 test ready"]);
});

test("a quiet week falls back to all-time totals instead of saying zero", () => {
  const segments = buildWeeklyHeadline({ events: [trend(OLD), trend(OLD)], proposalCount: 0, language: "en", now: NOW });
  assert.equal(sentence(segments), "Quiet week so far. In total we've tracked 2 rising searches.");
});

test("a brand with no findings yet gets the waiting line, and French plurals agree", () => {
  assert.equal(
    sentence(buildWeeklyHeadline({ events: [], proposalCount: 0, language: "en", now: NOW })),
    "Your strategist is reading your market. First findings land here.",
  );
  assert.equal(
    sentence(buildWeeklyHeadline({ events: [ads(RECENT, 2)], proposalCount: 2, language: "fr", now: NOW })),
    "Cette semaine, nous avons repéré 2 nouvelles pubs concurrentes. Votre stratège a 2 tests prêts.",
  );
});
