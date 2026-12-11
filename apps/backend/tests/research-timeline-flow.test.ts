import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import express from "express";
import cookieParser from "cookie-parser";
import { Pool } from "pg";

const MIGRATIONS = [
  "0000_windy_toxin.sql",
  "0004_site_analysis.sql",
  "0005_competitor_analysis.sql",
  "0006_brands.sql",
  "0007_discovery_messages.sql",
  "0008_studio_projects.sql",
  "0010_brand_brain.sql",
  "0011_brand_brain_discovery.sql",
  "0019_trial_credits.sql",
  "0020_studio_project_title.sql",
  "0021_billing.sql",
  "0023_brand_products.sql",
  "0038_brand_competitors.sql",
  "0041_competitor_spying.sql",
  "0042_social_spying.sql",
  "0024_trial_allowance.sql",
  "0045_brand_listening.sql",
  "0046_market_trends.sql",
  "0026_studio_campaigns.sql",
  "0047_strategist.sql",
  "0049_competitor_ad_last_seen.sql",
] as const;

/** Waits for background work the switch starts; it answers before the run ends. */
async function eventually<T>(read: () => Promise<T>, isDone: (value: T) => boolean): Promise<T> {
  const deadline = Date.now() + 10_000;
  for (;;) {
    const value = await read();
    if (isDone(value) || Date.now() > deadline) return value;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

test(
  "the research timeline is owner-only, lists only relevant customer mentions and competitor finds, and turning monitoring on starts a listening run",
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const url = process.env.TEST_DATABASE_URL!;
    assert.match(new URL(url).pathname, /^\/research_timeline_test_[a-z0-9_]+$/);
    process.env.LOCAL_DATABASE_URL = url;
    process.env.NODE_ENV = "test";
    process.env.BETTER_AUTH_SECRET = "isolated-timeline-test-secret-00000000000000";
    process.env.BETTER_AUTH_URL = "http://localhost:3002";
    // Scraping goes through a faked treg; the model key fails on purpose, so no call leaves the machine.
    process.env.TREG_TOKEN = "test-token";
    process.env.OPENAI_API_KEY = "test-no-network";
    const pool = new Pool({ connectionString: url });
    for (const file of MIGRATIONS)
      await pool.query(await readFile(`drizzle/${file}`, "utf8"));

    const realFetch = globalThis.fetch;
    const tregCalls: string[] = [];
    t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const target = String(input instanceof Request ? input.url : input);
      if (target.startsWith("https://treg.to/")) {
        tregCalls.push(target);
        if (target.includes("trustpilot"))
          return Response.json({
            rows: [
              { review_id: "fresh-1", url: "https://www.trustpilot.com/reviews/fresh-1", rating: 1, title: "Broke fast", text: "Sole split in a month.", likes: 0, date: "2026-12-01T00:00:00.000Z" },
            ],
          });
        return Response.json({ posts: [], items: [], comments: [] });
      }
      if (target.includes("openai.com"))
        return Response.json({ error: { message: "offline test" } }, { status: 401 });
      return realFetch(input, init);
    });

    const { auth, pool: authPool } = await import("../src/auth/auth");
    const { toNodeHandler } = await import("better-auth/node");
    const { brandBrainRouter } = await import("../src/Brand/brand-brain/brand-brain.routes");
    const { brandRouter } = await import("../src/Brand/brands/brand.routes");
    const app = express();
    app.use(cookieParser());
    app.all("/api/auth/*splat", toNodeHandler(auth));
    app.use(express.json());
    app.use("/api/brands", brandBrainRouter);
    app.use("/api/brands", brandRouter);
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}/api`;
    const call = (path: string, cookie = "", body?: object, method = "GET") =>
      realFetch(`${base}${path}`, {
        method,
        headers: { Cookie: cookie, Origin: "http://localhost:3010", "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
    async function signup(email: string) {
      const response = await call("/auth/sign-up/email", "", { name: "Timeline owner", email, password: "TestPassword123!" }, "POST");
      assert.equal(response.status, 200);
      return {
        id: (await response.json()).user.id as string,
        cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; "),
      };
    }

    try {
      const owner = await signup("timeline-owner@example.test");
      const stranger = await signup("timeline-stranger@example.test");
      const brandId = randomUUID();
      await pool.query(
        "INSERT INTO brand (id, name, url, user_id) VALUES ($1, 'Acme Shoes', 'https://www.acme-shoes.example/', $2)",
        [brandId, owner.id],
      );
      const timeline = `/brands/${brandId}/brain/listening`;

      assert.equal((await call(timeline)).status, 401);
      assert.equal((await call(timeline, stranger.cookie)).status, 404);

      const empty = await (await call(timeline, owner.cookie)).json();
      assert.deepEqual(empty.events, []);
      assert.ok(Date.parse(empty.nextChecks.customers) > Date.now());
      assert.ok(Date.parse(empty.nextChecks.competitors) > Date.now());
      assert.ok(Date.parse(empty.nextChecks.trends) > Date.now());

      const analysis = (relevant: boolean, topic: string) =>
        JSON.stringify({ relevant, sentiment: "negative", kind: "complaint", topic });
      for (const [externalId, value, likes] of [
        ["r1", analysis(true, "durability"), 2],
        ["r2", analysis(true, "durability"), 9],
        ["spam", analysis(false, "giveaway"), 50],
        ["waiting", null, 0],
      ] as const)
        await pool.query(
          `INSERT INTO brand_mention (brand_id, source, external_id, url, text, likes, analysis, first_seen_at)
           VALUES ($1, 'trustpilot', $2, $3, $4, $5, $6::jsonb, '2026-12-02T08:00:00Z')`,
          [brandId, externalId, `https://www.trustpilot.com/reviews/${externalId}`, `text ${externalId}`, likes, value],
        );
      const competitorId = randomUUID();
      await pool.query(
        "INSERT INTO brand_competitor (id, brand_id, name, type, source) VALUES ($1, $2, 'Handsmith', 'direct', 'user')",
        [competitorId, brandId],
      );
      await pool.query(
        `INSERT INTO competitor_ad (brand_id, competitor_id, meta_ad_id, ad, first_seen_at)
         VALUES ($1, $2, '1234567890', $3::jsonb, '2026-12-02T06:00:00Z')`,
        [brandId, competitorId, JSON.stringify({ id: "1234567890", advertiser: "Handsmith", text: "No greasy feel.", imageUrl: null, videoUrl: null, sourceUrl: "https://www.facebook.com/ads/library/?id=1234567890", active: true })],
      );

      for (const [query, analysis] of [
        ["best fresh dog food", { relevant: true, why: "Buyers compare fresh brands." }],
        ["french bulldog", { relevant: false, why: "A dog breed." }],
      ] as const)
        await pool.query(
          `INSERT INTO market_trend (brand_id, term, query, growth, is_breakout, geo, url, analysis, first_seen_at)
           VALUES ($1, 'dog food', $2, 50, false, 'US', 'https://trends.google.com/x', $3::jsonb, '2026-12-02T09:00:00Z')`,
          [brandId, query, JSON.stringify(analysis)],
        );

      const filled = await (await call(timeline, owner.cookie)).json();
      assert.deepEqual(
        filled.events.map((event: { type: string; count: number }) => [event.type, event.count]),
        [
          ["trend", undefined],
          ["mentions", 2],
          ["competitor-ads", 1],
        ],
      );
      assert.equal(filled.events[0].query, "best fresh dog food");
      assert.equal(filled.events[0].why, "Buyers compare fresh brands.");
      assert.ok(!JSON.stringify(filled).includes("french bulldog"), "irrelevant searches stay out");
      filled.events.shift();
      assert.equal(filled.events[0].topic, "durability");
      assert.equal(filled.events[0].quote, "text r2", "the most-liked mention is quoted");
      assert.equal(filled.events[1].competitor, "Handsmith");

      // Monitoring refreshes an ad it sees again, and research reuses only ads seen in its last passes.
      const { spyOnCompetitors } = await import("../src/competitors");
      const { loadStoredCompetitorAds } = await import("../src/studio/harness/stored-competitor-ads");
      await pool.query(
        "INSERT INTO brand_competitor (brand_id, name, type, source, meta_page_id) VALUES ($1, 'Pawsome', 'direct', 'user', '555')",
        [brandId],
      );
      const pageAd = (imageUrl: string) => ({
        id: "777", advertiser: "Pawsome", text: "Fish bites", imageUrl, videoUrl: null,
        sourceUrl: "https://www.facebook.com/ads/library/?id=777", active: true,
      });
      assert.equal((await spyOnCompetitors(brandId, async () => [pageAd("https://img/old.jpg")])).added, 1);
      await pool.query("UPDATE competitor_ad SET last_seen_at = now() - interval '3 days' WHERE meta_ad_id = '777'");
      assert.deepEqual(await loadStoredCompetitorAds(brandId), {});
      assert.equal((await spyOnCompetitors(brandId, async () => [pageAd("https://img/fresh.jpg")])).added, 0);
      const fresh = await loadStoredCompetitorAds(brandId);
      assert.deepEqual(fresh["555"]?.map(({ id, media }) => [id, media]), [["777", ["https://img/fresh.jpg"]]]);
      assert.ok(!JSON.stringify(filled).includes("giveaway"), "irrelevant mentions stay out");

      // Turning monitoring off starts nothing.
      assert.equal((await call(`/brands/${brandId}`, owner.cookie, { competitorSpying: false }, "PATCH")).status, 200);
      assert.equal((await call(`/brands/${brandId}`, stranger.cookie, { competitorSpying: true }, "PATCH")).status, 404);
      assert.equal(tregCalls.length, 0);

      // Turning it on answers at once and reads the brand in the background.
      const switched = await call(`/brands/${brandId}`, owner.cookie, { competitorSpying: true }, "PATCH");
      assert.equal(switched.status, 200);
      assert.deepEqual(await switched.json(), { competitorSpying: true });
      const stored = await eventually(
        async () => (await pool.query("SELECT 1 FROM brand_mention WHERE brand_id = $1 AND external_id = 'fresh-1'", [brandId])).rowCount,
        (rows) => rows === 1,
      );
      assert.equal(stored, 1, "the switch-on run stored the new review");
      assert.ok(tregCalls.some((target) => target.includes("trustpilot")));
      const operation = await eventually(
        async () => (await pool.query("SELECT request_key, status FROM billable_operation WHERE user_id = $1 AND action = 'brand_listening'", [owner.id])).rows,
        (rows) => rows.length === 1 && rows[0].status !== "running",
      );
      assert.match(operation[0].request_key, new RegExp(`^brand-listening:${brandId}:switch:`));
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
      await authPool.end();
      await pool.end();
    }
  },
);
