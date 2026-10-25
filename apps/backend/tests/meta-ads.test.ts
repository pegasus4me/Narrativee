import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeMetaAdSearch,
  searchMetaAds,
} from "../src/ad-references/meta-ads.service";
import {
  AdReferenceError,
  searchAdReferences,
} from "../src/ad-references/ad-references.service";

test("Meta normalization strips token-bearing snapshots and pagination URLs", () => {
  const ad = {
    id: "123",
    page_name: "Brand",
    ad_creative_bodies: ["First", "Second"],
    ad_delivery_start_time: "2026-10-01T00:00:00+0000",
    ad_delivery_stop_time: "2026-10-20T00:00:00+0000",
    eu_total_reach: 120000,
    publisher_platforms: ["facebook", "instagram"],
    ad_snapshot_url: "https://facebook.com/?access_token=secret",
  };
  const result = normalizeMetaAdSearch({
    data: [ad, ad, { id: "invalid" }],
    paging: {
      next: "https://graph.facebook.com/?access_token=secret",
      cursors: { after: "next-cursor" },
    },
  });
  assert.deepEqual(result, {
    items: [
      {
        id: "123",
        advertiser: "Brand",
        pageId: null,
        text: "First\n\nSecond",
        sourceUrl: "https://www.facebook.com/ads/library/?id=123",
        imageUrl: null,
        videoUrl: null,
        active: true,
        startedAt: "2026-10-01T00:00:00+0000",
        endedAt: "2026-10-20T00:00:00+0000",
        euReach: 120000,
        platforms: ["FACEBOOK", "INSTAGRAM"],
      },
    ],
    cursor: "next-cursor",
  });
  assert.ok(!JSON.stringify(result).includes("secret"));
  assert.equal(
    normalizeMetaAdSearch({ data: [], paging: { cursors: { after: "last" } } })
      .cursor,
    null,
  );
  assert.throws(() => normalizeMetaAdSearch({ error: {} }));
});

test("official Meta search uses bearer auth and preserves search and cursor parameters", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const request = new URL(url);
    assert.equal(request.origin, "https://graph.facebook.com");
    assert.equal(request.pathname, "/v25.0/ads_archive");
    assert.equal(request.searchParams.get("search_terms"), "brand & product");
    assert.equal(request.searchParams.get("ad_reached_countries"), '["FR"]');
    assert.equal(request.searchParams.get("ad_active_status"), "ACTIVE");
    assert.equal(
      request.searchParams.get("fields"),
      "id,page_id,page_name,ad_creative_bodies,ad_delivery_start_time,ad_delivery_stop_time,eu_total_reach,publisher_platforms",
    );
    assert.equal(
      request.searchParams.get("publisher_platforms"),
      '["FACEBOOK"]',
    );
    assert.equal(request.searchParams.get("ad_type"), "ALL");
    assert.equal(request.searchParams.get("after"), "next");
    assert.ok(!url.includes("secret"));
    assert.equal(
      new Headers(init.headers).get("Authorization"),
      "Bearer secret",
    );
    return Response.json({ data: [] });
  });
  assert.deepEqual(
    await searchMetaAds(
      {
        query: "brand & product",
        country: "FR",
        cursor: "next",
        publisherPlatforms: ["FACEBOOK"],
      },
      "secret",
    ),
    { items: [], cursor: null },
  );
});

test("Meta errors never expose provider messages, tokens or pagination URLs", async (t) => {
  for (const [code, status, expected] of [
    [190, 401, 503],
    [10, 400, 503],
    [4, 400, 429],
    [1, 500, 502],
  ]) {
    t.mock.method(globalThis, "fetch", async () =>
      Response.json(
        { error: { code, message: "secret provider details" } },
        { status },
      ),
    );
    await assert.rejects(
      searchMetaAds({ query: "brand", country: "FR" }, "secret"),
      (error: unknown) =>
        error instanceof AdReferenceError &&
        error.status === expected &&
        !error.message.includes("secret"),
    );
  }
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ unexpected: true }),
  );
  await assert.rejects(
    searchMetaAds({ query: "brand", country: "FR" }, "secret"),
    AdReferenceError,
  );
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error("secret request URL");
  });
  await assert.rejects(
    searchMetaAds({ query: "brand", country: "FR" }, "secret"),
    (error: unknown) =>
      error instanceof AdReferenceError && !error.message.includes("secret"),
  );
});

test("Meta token takes precedence over ScrapeCreators, accepts legacy spelling and caches results", async (t) => {
  const saved = {
    META_ACCESS_TOKEN: process.env.META_ACCESS_TOKEN,
    META_ACCEESS_TOKEN: process.env.META_ACCEESS_TOKEN,
    SCRAPECREATORS_API_KEY: process.env.SCRAPECREATORS_API_KEY,
  };
  t.after(() => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  delete process.env.META_ACCESS_TOKEN;
  process.env.META_ACCEESS_TOKEN = "legacy-secret";
  process.env.SCRAPECREATORS_API_KEY = "scraper-secret";
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    calls++;
    assert.equal(new URL(url).hostname, "graph.facebook.com");
    assert.equal(
      new Headers(init.headers).get("Authorization"),
      `Bearer ${process.env.META_ACCESS_TOKEN || "legacy-secret"}`,
    );
    return Response.json({ data: [] });
  });
  const input = { query: "meta-cache-test", country: "FR" };
  await searchAdReferences(input);
  await searchAdReferences(input);
  assert.equal(calls, 1);
  process.env.META_ACCESS_TOKEN = "canonical-secret";
  await searchAdReferences({ ...input, cursor: "page-two" });
  assert.equal(calls, 2);
});
