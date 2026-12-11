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
  "0012_studio_canvas.sql",
  "0014_studio_message_agent.sql",
  "0015_studio_agent_threads.sql",
  "0016_studio_agent_settings.sql",
  "0017_studio_media_models.sql",
  "0018_studio_approvals.sql",
  "0019_trial_credits.sql",
  "0020_studio_project_title.sql",
  "0021_billing.sql",
  "0023_brand_products.sql",
  "0038_brand_competitors.sql",
  "0041_competitor_spying.sql",
  "0042_social_spying.sql",
  "0040_studio_asset_source.sql",
  "0024_trial_allowance.sql",
  "0026_studio_campaigns.sql",
  "0027_campaign_workflow_state.sql",
  "0028_studio_project_product.sql",
  "0030_creative_harness.sql",
  "0031_campaign_goal.sql",
  "0032_campaign_context.sql",
  "0033_creative_attribution.sql",
  "0035_creative_ad_copy.sql",
  "0036_creative_favorites.sql",
  "0037_campaign_share.sql",
  "0045_brand_listening.sql",
  "0046_market_trends.sql",
  "0047_strategist.sql",
  "0050_strategist_chat.sql",
  "0051_strategist_campaign_setup.sql",
] as const;

test(
  "the strategist's proposals are owner-only, starting one makes its campaign and creative once, setting one aside hides it, and campaigns report their progress",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    const url = process.env.TEST_DATABASE_URL!;
    assert.match(new URL(url).pathname, /^\/strategist_flow_test_[a-z0-9_]+$/);
    process.env.LOCAL_DATABASE_URL = url;
    process.env.NODE_ENV = "test";
    process.env.BETTER_AUTH_SECRET = "isolated-strategist-test-secret-000000000000";
    process.env.BETTER_AUTH_URL = "http://localhost:3002";
    process.env.OPENAI_API_KEY = "test-no-network";
    const pool = new Pool({ connectionString: url });
    for (const file of MIGRATIONS) await pool.query(await readFile(`drizzle/${file}`, "utf8"));

    const { auth, pool: authPool } = await import("../src/auth/auth");
    const { toNodeHandler } = await import("better-auth/node");
    const { brandBrainRouter } = await import("../src/Brand/brand-brain/brand-brain.routes");
    const { createStudioRouter } = await import("../src/studio/studio.routes");
    const app = express();
    app.use(cookieParser());
    app.all("/api/auth/*splat", toNodeHandler(auth));
    app.use(express.json());
    app.use("/api/brands", brandBrainRouter);
    app.use("/api/studio/projects", createStudioRouter());
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}/api`;
    const call = (path: string, cookie = "", method = "GET", body?: object) =>
      fetch(`${base}${path}`, {
        method,
        headers: { Cookie: cookie, Origin: "http://localhost:3010", "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
    async function signup(email: string) {
      const response = await call("/auth/sign-up/email", "", "POST", { name: "Strategist owner", email, password: "TestPassword123!" });
      assert.equal(response.status, 200);
      return {
        id: (await response.json()).user.id as string,
        cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; "),
      };
    }

    try {
      const owner = await signup("strategist-owner@example.test");
      const stranger = await signup("strategist-stranger@example.test");
      const brandId = randomUUID();
      const productId = randomUUID();
      await pool.query("INSERT INTO brand (id, name, url, user_id) VALUES ($1, 'Sundays', 'https://sundays.example/', $2)", [brandId, owner.id]);
      await pool.query("INSERT INTO brand_product (id, brand_id, name, description) VALUES ($1, $2, 'Fish Small Bites', '8mm fish pieces')", [productId, brandId]);
      const strategist = `/brands/${brandId}/brain/strategist`;

      assert.equal((await call(strategist)).status, 401);
      assert.equal((await call(strategist, stranger.cookie)).status, 404);
      assert.deepEqual(await (await call(strategist, owner.cookie)).json(), { review: null, proposals: [] });

      const { rows: [review] } = await pool.query(
        `INSERT INTO strategist_review (brand_id, note, strategy) VALUES ($1, 'Competitors push fish.', $2::jsonb) RETURNING id`,
        [brandId, JSON.stringify({ summary: "Small dogs first.", learnings: [], watching: [] })],
      );
      const evidence = JSON.stringify([{ eventId: "ads:1", feed: "competitors", source: "meta", label: "Meta Ad Library · Open Farm launched 18 new ads", url: "https://www.facebook.com/ads/library/?id=1" }]);
      const propose = async (title: string) =>
        (
          await pool.query(
            `INSERT INTO strategist_proposal (brand_id, review_id, product_id, title, angle, why_now, hypothesis, win_signal, evidence)
             VALUES ($1, $2, $3, $4, 'Fish sized for small dogs.', 'Competitors push fish.', 'If we show it, they buy.', 'Better clicks.', $5::jsonb) RETURNING id`,
            [brandId, review.id, productId, title, evidence],
          )
        ).rows[0].id as string;
      const fish = await propose("Fish benefits in small bites");
      const other = await propose("Another test");

      const state = await (await call(strategist, owner.cookie)).json();
      assert.equal(state.review.note, "Competitors push fish.");
      assert.deepEqual(state.proposals.map(({ title, productName }: { title: string; productName: string }) => [title, productName]).sort(), [
        ["Another test", "Fish Small Bites"],
        ["Fish benefits in small bites", "Fish Small Bites"],
      ]);

      assert.equal((await call(`${strategist}/proposals/${fish}/start`, stranger.cookie, "POST")).status, 404);
      const started = await call(`${strategist}/proposals/${fish}/start`, owner.cookie, "POST");
      assert.equal(started.status, 201);
      const { campaignId, projectId, brief } = await started.json();
      assert.match(brief, /^Test: Fish benefits in small bites\.\nAngle: Fish sized for small dogs\./);
      const { rows: [project] } = await pool.query("SELECT campaign_id, product_id, title FROM studio_project WHERE id = $1", [projectId]);
      assert.deepEqual(project, { campaign_id: campaignId, product_id: productId, title: "Fish benefits in small bites" });
      assert.equal((await call(`${strategist}/proposals/${fish}/start`, owner.cookie, "POST")).status, 404, "a second click starts nothing");
      assert.equal(Number((await pool.query("SELECT count(*) FROM studio_campaign WHERE brand_id = $1", [brandId])).rows[0].count), 1);

      assert.equal((await call(`${strategist}/proposals/${other}/dismiss`, stranger.cookie, "POST")).status, 404);
      assert.equal((await call(`${strategist}/proposals/${other}/dismiss`, owner.cookie, "POST")).status, 200);
      assert.deepEqual((await (await call(strategist, owner.cookie)).json()).proposals, []);
      assert.deepEqual(
        (await pool.query("SELECT title, status, campaign_id FROM strategist_proposal WHERE brand_id = $1 ORDER BY title", [brandId])).rows,
        [
          { title: "Another test", status: "dismissed", campaign_id: null },
          { title: "Fish benefits in small bites", status: "started", campaign_id: campaignId },
        ],
      );

      // The conversation: a chat test shows only in the chat, and a new one replaces the one still open.
      const { saveChatTurn } = await import("../src/strategist/strategist-chat.store");
      const chat = `${strategist}/chat`;
      assert.equal((await call(chat, stranger.cookie)).status, 404);
      assert.deepEqual(await (await call(chat, owner.cookie)).json(), { messages: [] });
      assert.equal((await call(chat, owner.cookie, "POST", { text: "  " })).status, 400);
      const setup = { name: "Holiday price push", goal: "launch" as const, context: { format: "image" as const, platforms: ["instagram" as const], markets: ["FR", "BE"] } };
      const draft = (title: string) => ({ title, productId, angle: "Cheaper per meal.", whyNow: "The team asked.", hypothesis: "They switch.", winSignal: "More purchases.", evidence: [], campaign: setup });
      await saveChatTurn(brandId, "a price test", { message: "Which market?", choices: ["France", "Belgium"], proposal: null }, null);
      assert.deepEqual((await (await call(chat, owner.cookie)).json()).messages[1].choices, ["France", "Belgium"]);
      await saveChatTurn(brandId, "France and Belgium", { message: "Here is one.", choices: [], proposal: draft("Price per meal") }, null);
      const firstTest = (await (await call(chat, owner.cookie)).json()).messages[3].proposal.id as string;
      await saveChatTurn(brandId, "cheaper still", { message: "Revised.", choices: [], proposal: draft("Price per day") }, firstTest);
      const { messages } = await (await call(chat, owner.cookie)).json();
      assert.deepEqual(
        messages.map(({ role, content, proposal }: { role: string; content: string; proposal: { title: string; status: string; productName: string } | null }) => [role, content, proposal && [proposal.title, proposal.status, proposal.productName]]),
        [
          ["brand", "a price test", null],
          ["strategist", "Which market?", null],
          ["brand", "France and Belgium", null],
          ["strategist", "Here is one.", ["Price per meal", "dismissed", "Fish Small Bites"]],
          ["brand", "cheaper still", null],
          ["strategist", "Revised.", ["Price per day", "open", "Fish Small Bites"]],
        ],
      );
      assert.deepEqual((await (await call(strategist, owner.cookie)).json()).proposals, [], "chat tests stay out of the daily list");
      // Starting it creates the campaign the conversation set up, and the creative is the test.
      const chatTest = messages.at(-1).proposal.id as string;
      const chatStart = await (await call(`${strategist}/proposals/${chatTest}/start`, owner.cookie, "POST")).json();
      assert.deepEqual(
        (await pool.query("SELECT title, goal, context FROM studio_campaign WHERE id = $1", [chatStart.campaignId])).rows[0],
        { title: "Holiday price push", goal: "launch", context: setup.context },
      );
      assert.equal((await pool.query("SELECT title FROM studio_project WHERE id = $1", [chatStart.projectId])).rows[0].title, "Price per day");
      await pool.query("DELETE FROM studio_project WHERE id = $1", [chatStart.projectId]);
      await pool.query("DELETE FROM studio_campaign WHERE id = $1", [chatStart.campaignId]);


      const listed = async () => (await (await call(`/studio/projects/campaigns?brandId=${brandId}`, owner.cookie)).json())[0].progress;
      assert.deepEqual(await listed(), { runStatus: null, adsMade: 0, adsLive: 0 });
      await pool.query(
        `INSERT INTO creative_run (project_id, user_id, objective, status, context, budget_micro) VALUES ($1, $2, 'Fish for small dogs test', 'awaiting_review', '{}', 100000)`,
        [projectId, owner.id],
      );
      const { rows: [asset] } = await pool.query(
        `INSERT INTO studio_asset (project_id, object_key, mime_type, bytes, width, height) VALUES ($1, 'k/1.png', 'image/png', 1, 1, 1) RETURNING id`,
        [projectId],
      );
      await pool.query("INSERT INTO creative_ad_link (asset_id, brand_id, meta_ad_id, method) VALUES ($1, $2, '123', 'manual')", [asset.id, brandId]);
      assert.deepEqual(await listed(), { runStatus: "awaiting_review", adsMade: 1, adsLive: 1 });
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
      await authPool.end();
      await pool.end();
    }
  },
);
