import assert from "node:assert/strict";
import { test } from "node:test";
import { readCompetitorAds } from "../src/competitors";
import type { AdReference } from "../src/ad-references/ad-references.types";
import { normalizeCompanyAds } from "../src/ad-references/ad-references.service";

const ad = (id: string, pageId: string): AdReference => ({
  id,
  advertiser: "Rival",
  pageId,
  text: "",
  imageUrl: null,
  videoUrl: null,
  sourceUrl: `https://www.facebook.com/ads/library/?id=${id}`,
  active: true,
});

test("spying reads each competitor page once, skips pageless competitors and survives a failing page", async () => {
  const searched: string[] = [];
  const { found, failed } = await readCompetitorAds(
    [
      { id: "a", metaPageId: "111" },
      { id: "b", metaPageId: null },
      { id: "c", metaPageId: "222" },
      { id: "d", metaPageId: "333" },
    ],
    async (pageId) => {
      searched.push(pageId);
      if (pageId === "222") throw new Error("Meta rejected the page");
      return [ad("1", pageId), ad("2", pageId)];
    },
  );
  assert.deepEqual(searched, ["111", "222", "333"]);
  assert.equal(failed, 1);
  assert.deepEqual(
    found.map(({ competitorId, ad }) => `${competitorId}:${ad.id}`),
    ["a:1", "a:2", "d:1", "d:2"],
  );
});

test("company ads keep page, dates and platforms, and read catalog ad copy from the card", () => {
  const imageUrl = "https://scontent.xx.fbcdn.net/card.jpg";
  const [catalogAd, plainAd] = normalizeCompanyAds({
    success: true,
    credits_remaining: 10,
    results: [
      {
        ad_archive_id: "1",
        page_id: "634050770016568",
        page_name: "The Farmer's Dog",
        is_active: true,
        start_date_string: "2026-06-04T07:00:00.000Z",
        publisher_platform: ["facebook", "INSTAGRAM"],
        snapshot: {
          body: { text: "{{product.brand}}" },
          cards: [{ body: "Get 50% off your first box", original_image_url: imageUrl }],
        },
      },
      { ad_archive_id: "2", snapshot: { body: { text: "Plain copy" } } },
      { ad_archive_id: "not-a-number" },
    ],
  });
  assert.equal(catalogAd.text, "Get 50% off your first box");
  assert.equal(catalogAd.pageId, "634050770016568");
  assert.equal(catalogAd.imageUrl, imageUrl);
  assert.equal(catalogAd.startedAt, "2026-06-04T07:00:00.000Z");
  assert.deepEqual(catalogAd.platforms, ["FACEBOOK", "INSTAGRAM"]);
  assert.equal(plainAd.text, "Plain copy");
  assert.throws(() => normalizeCompanyAds({ success: false }));
});
