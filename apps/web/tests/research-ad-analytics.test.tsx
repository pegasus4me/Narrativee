import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AdAnalyticsSection from "../app/components/studio/research/AdAnalyticsSection";
import { LanguageContext } from "../app/components/providers/language-context";
import type { AdAnalytics, AdSignalStat } from "../lib/api/harness";

function signal(overrides: Partial<AdSignalStat>): AdSignalStat {
  return {
    kind: "keyword",
    label: "rituel",
    adIds: ["1", "2"],
    advertisers: ["Rival Greens"],
    bestRank: 1,
    averageRank: 1.5,
    euReach: 90_000,
    maxDaysRunning: 50,
    maxVariants: 3,
    ...overrides,
  };
}

const analytics: AdAnalytics = {
  source: "competitors",
  adCount: 4,
  keywords: [signal({})],
  phrases: [],
  hooks: [
    {
      adId: "1",
      advertiser: "Rival Greens",
      rank: 1,
      text: "Ton rituel du matin",
    },
  ],
  formats: [signal({ kind: "format", label: "video", adIds: ["1"] })],
  offers: [],
  ctas: [],
  themes: [],
  advertisers: [
    {
      advertiser: "Rival Greens",
      adCount: 2,
      bestRank: 1,
      formats: ["video"],
      themes: ["Morning ritual"],
    },
  ],
  topSignals: [signal({})],
  method: [],
};

function render(language: "en" | "fr", t: (text: string) => string) {
  return renderToStaticMarkup(
    <LanguageContext.Provider value={{ language, setLanguage: () => {}, t }}>
      <AdAnalyticsSection analytics={analytics} />
    </LanguageContext.Provider>,
  );
}

test("competitor analytics chart each signal as a share of the selected ads with its rank", () => {
  const markup = render("en", (text) => text);
  assert.match(markup, /What competitors keep funding/);
  assert.match(markup, /Not conversions or spend/);
  // keyword column and top-signal column each reach 2 of 4 ads
  assert.equal(markup.match(/height:50%/g)?.length, 2);
  assert.match(markup, /rituel: 2\/4 · best #1/);
  assert.match(markup, /“Ton rituel du matin”/);
  assert.match(markup, /Morning ritual/);
  assert.match(markup, /Rival Greens: 2\/4/);
  assert.match(markup, /2\/4 · best #1 · video/);
});

test("advertisers past the fixed colour slots fold into Other", () => {
  const advertisers = ["A", "B", "C", "D", "E", "F"].map((name) => ({
    advertiser: name,
    adCount: 1,
    bestRank: 1,
    formats: [],
    themes: [],
  }));
  const markup = renderToStaticMarkup(
    <LanguageContext.Provider
      value={{ language: "en", setLanguage: () => {}, t: (text) => text }}
    >
      <AdAnalyticsSection analytics={{ ...analytics, adCount: 6, advertisers }} />
    </LanguageContext.Provider>,
  );
  assert.match(markup, /Other: 2\/6/);
  assert.doesNotMatch(markup, /E: 1\/6/);
});

test("only harness-named signals are translated, ad keywords stay in the ad's language", () => {
  const markup = render("fr", (text) =>
    text === "video" ? "vidéo" : text === "rituel" ? "WRONG" : text,
  );
  assert.match(markup, /vidéo/);
  assert.match(markup, /rituel/);
  assert.doesNotMatch(markup, /WRONG/);
});
