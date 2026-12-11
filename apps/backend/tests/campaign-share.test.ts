import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import express from "express";
import cookieParser from "cookie-parser";
import { Pool } from "pg";

test(
  "a shared campaign link is read-only, scoped to its campaign and revocable",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    const url = process.env.TEST_DATABASE_URL!;
    assert.match(
      new URL(url).pathname,
      /^\/campaign_share_test_[a-z0-9_]+$/,
      "Use an isolated empty campaign_share_test_* database",
    );
    process.env.LOCAL_DATABASE_URL = url;
    process.env.NODE_ENV = "test";
    process.env.BETTER_AUTH_SECRET = "isolated-share-test-secret-0000000000000";
    process.env.BETTER_AUTH_URL = "http://localhost:3002";
    process.env.SUPABASE_STORAGE_ENDPOINT = "";
    const directory = await mkdtemp(join(tmpdir(), "narrativee-share-test-"));
    process.env.BRAND_BRAIN_LOCAL_DIR = directory;
    const pool = new Pool({ connectionString: url });
    for (const file of [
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
      "0024_trial_allowance.sql",
      "0026_studio_campaigns.sql",
      "0027_campaign_workflow_state.sql",
      "0028_studio_project_product.sql",
      "0030_creative_harness.sql",
      "0031_campaign_goal.sql",
      "0032_campaign_context.sql",
      "0035_creative_ad_copy.sql",
      "0036_creative_favorites.sql",
      "0037_campaign_share.sql",
    ])
      await pool.query(await readFile(`drizzle/${file}`, "utf8"));
    const { auth } = await import("../src/auth/auth");
    const { toNodeHandler } = await import("better-auth/node");
    const { createStudioRouter } = await import("../src/studio/studio.routes");
    const { createShareRouter } = await import("../src/studio/share.routes");
    const { uploadAsset } = await import("../src/Brand/brand-brain/storage");
    const app = express();
    app.use(cookieParser());
    app.all("/api/auth/*splat", toNodeHandler(auth));
    app.use(express.json());
    app.use("/api/studio/projects", createStudioRouter());
    app.use("/api/share", createShareRouter());
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}/api`;
    const call = (path: string, cookie = "", method = "GET") =>
      fetch(`${base}${path}`, {
        method,
        headers: { Cookie: cookie, Origin: "http://localhost:3010" },
      });
    const signup = async (email: string) => {
      const response = await fetch(`${base}/auth/sign-up/email`, {
        method: "POST",
        headers: {
          Origin: "http://localhost:3010",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Share tester",
          email,
          password: "TestPassword123!",
        }),
      });
      assert.equal(response.status, 200, await response.clone().text());
      return {
        cookie: response.headers
          .getSetCookie()
          .map((value) => value.split(";")[0])
          .join("; "),
        id: (await response.json()).user.id as string,
      };
    };
    // A campaign with one project holding a placed creative and a private upload.
    const seedCampaign = async (userId: string, brandName: string) => {
      const brandId = randomUUID();
      const campaignId = randomUUID();
      const projectId = randomUUID();
      const creativeId = randomUUID();
      const uploadId = randomUUID();
      await pool.query(
        "INSERT INTO brand (id,name,user_id) VALUES ($1,$2,$3)",
        [brandId, brandName, userId],
      );
      await pool.query(
        "INSERT INTO studio_campaign (id,brand_id,user_id,title,goal) VALUES ($1,$2,$3,'Spring launch','launch')",
        [campaignId, brandId, userId],
      );
      await pool.query(
        "INSERT INTO studio_project (id,brand_id,user_id,campaign_id,title) VALUES ($1,$2,$3,$4,'Hero creative')",
        [projectId, brandId, userId, campaignId],
      );
      for (const id of [creativeId, uploadId]) {
        const key = `${brandId}/studio/${projectId}/${id}.png`;
        await uploadAsset(key, Buffer.from(id), "image/png");
        await pool.query(
          "INSERT INTO studio_asset (id,project_id,object_key,mime_type,bytes,width,height) VALUES ($1,$2,$3,'image/png',36,1080,1080)",
          [id, projectId, key],
        );
      }
      await pool.query(
        "INSERT INTO studio_canvas (project_id,snapshot) VALUES ($1,$2)",
        [
          projectId,
          JSON.stringify({
            canvas: {
              objects: [
                {
                  type: "rect",
                  data: { role: "artboard", assetId: creativeId, name: "Hero" },
                },
              ],
            },
          }),
        ],
      );
      await pool.query(
        "INSERT INTO creative_run (project_id,user_id,objective,status,context,checkpoint,budget_micro) VALUES ($1,$2,'Launch the spring range','completed','{}',$3,10000)",
        [
          projectId,
          userId,
          JSON.stringify({
            proposals: {
              summary: "Lead with freshness",
              angles: [
                {
                  id: "a1",
                  family: "problem",
                  title: "Fresh start",
                  audience: "Busy parents",
                  problem: "No time",
                  message: "Ready in minutes",
                  hook: "Spring is here",
                  visualDirection: "Bright kitchen",
                  rationale: "Seasonal demand",
                  hypothesis: "Seasonal hooks lift CTR",
                  signals: [],
                  hookOptions: [
                    { text: "Spring is here", score: 5, reason: "Specific and in the buyers' words." },
                    { text: "Discover our product", score: 2, reason: "Only announces the product." },
                  ],
                  sourceUrls: ["https://example.test/private-source"],
                },
              ],
            },
          }),
        ],
      );
      return { campaignId, creativeId, uploadId };
    };

    try {
      const owner = await signup("share-owner@example.test");
      const other = await signup("share-other@example.test");
      const mine = await seedCampaign(owner.id, "Acme");
      const theirs = await seedCampaign(other.id, "Rival");
      const share = `/campaigns/${mine.campaignId}/share`;

      assert.equal((await call(`/studio/projects${share}`, "", "PUT")).status, 401);
      assert.equal(
        (await call(`/studio/projects${share}`, other.cookie, "PUT")).status,
        404,
        "Only the owner can share a campaign",
      );

      const created = await call(`/studio/projects${share}`, owner.cookie, "PUT");
      assert.equal(created.status, 200);
      const { shareToken } = (await created.json()) as { shareToken: string };
      assert.match(shareToken, /^[A-Za-z0-9_-]{32}$/);
      const again = await call(`/studio/projects${share}`, owner.cookie, "PUT");
      assert.equal(
        ((await again.json()) as { shareToken: string }).shareToken,
        shareToken,
        "Sharing again reuses the same link",
      );

      const view = await call(`/share/${shareToken}`);
      assert.equal(view.status, 200);
      const body = await view.json();
      assert.equal(body.title, "Spring launch");
      assert.equal(body.brandName, "Acme");
      assert.deepEqual(
        body.creatives.map((item: { assetId: string }) => item.assetId),
        [mine.creativeId],
      );
      assert.equal(body.projects[0].research.angles[0].hook, "Spring is here");
      const serialized = JSON.stringify(body);
      for (const secret of [
        owner.id,
        theirs.creativeId,
        "Rival",
        "private-source",
        "userId",
      ])
        assert.ok(!serialized.includes(secret), `Leaked ${secret}`);

      const image = await call(`/share/${shareToken}/assets/${mine.creativeId}`);
      assert.equal(image.status, 200);
      assert.equal(await image.text(), mine.creativeId);
      assert.equal(
        (await call(`/share/${shareToken}/assets/${mine.uploadId}`)).status,
        404,
        "Assets that are not shown creatives stay private",
      );
      assert.equal(
        (await call(`/share/${shareToken}/assets/${theirs.creativeId}`)).status,
        404,
        "A token never opens another campaign's images",
      );
      assert.equal((await call(`/share/${"x".repeat(32)}`)).status, 404);
      assert.equal((await call("/share/not-a-token")).status, 404);

      assert.equal(
        (await call(`/studio/projects${share}`, other.cookie, "DELETE")).status,
        404,
      );
      assert.equal(
        (await call(`/studio/projects${share}`, owner.cookie, "DELETE")).status,
        200,
      );
      assert.equal((await call(`/share/${shareToken}`)).status, 404);
      assert.equal(
        (await call(`/share/${shareToken}/assets/${mine.creativeId}`)).status,
        404,
        "A revoked link stops serving images",
      );
      const renewed = await call(`/studio/projects${share}`, owner.cookie, "PUT");
      assert.notEqual(
        ((await renewed.json()) as { shareToken: string }).shareToken,
        shareToken,
        "Sharing after revoking issues a new link",
      );
    } finally {
      server.close();
      await pool.end();
      await rm(directory, { recursive: true, force: true });
    }
  },
);
