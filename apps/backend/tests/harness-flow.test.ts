import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import test from "node:test";
import express from "express";
import { Pool } from "pg";

test(
  "harness HTTP ownership, durable checkpoints, lease fencing, stop/resume and review persistence",
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const url = process.env.TEST_DATABASE_URL!;
    assert.match(new URL(url).pathname, /^\/harness_flow_test_[a-z0-9_]+$/);
    assert.ok(["127.0.0.1", "localhost"].includes(new URL(url).hostname));
    Object.assign(process.env, {
      LOCAL_DATABASE_URL: url,
      NODE_ENV: "test",
      TREG_TOKEN: "test",
      TRIGGER_SECRET_KEY: "tr_dev_test",
      TRIGGER_PROJECT_REF: "proj_test",
      OPENAI_API_KEY: "test",
    });
    await promisify(execFile)(
      process.execPath,
      ["--import", "tsx", "scripts/migrate-brands.ts"],
      { env: process.env, timeout: 30000 },
    );
    const database = new Pool({ connectionString: url });
    const { auth, pool } = await import("../src/auth/auth");
    const { toNodeHandler } = await import("better-auth/node");
    const { createHarnessRouter } = await import(
      "../src/studio/harness/harness.routes"
    );
    const { verifyAuth } = await import("../src/middleware/auth");
    const { queueAngleAds } = await import(
      "../src/studio/harness/angle-ads.store"
    );
    const { claimRun, assertActive, saveCheckpoint, finishRun } = await import(
      "../src/studio/harness/harness.store"
    );
    const app = express();
    app.all("/api/auth/*splat", toNodeHandler(auth));
    app.use(express.json());
    app.use(
      "/api/studio/projects",
      verifyAuth,
      createHarnessRouter(async () => {}),
    );
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const call = (path: string, cookie = "", init: RequestInit = {}) =>
      fetch(`http://127.0.0.1:${address.port}/api${path}`, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3010",
          Cookie: cookie,
          ...init.headers,
        },
      });
    async function signup(email: string) {
      const response = await call("/auth/sign-up/email", "", {
        method: "POST",
        body: JSON.stringify({
          name: "Owner",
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
    }
    try {
      const owner = await signup("harness@example.test"),
        other = await signup("other@example.test");
      const {
        rows: [brand],
      } = await database.query(
        "INSERT INTO brand(user_id,name) VALUES($1,'Haircare') RETURNING id",
        [owner.id],
      );
      const {
        rows: [product],
      } = await database.query(
        "INSERT INTO brand_product(brand_id,name,description) VALUES($1,'Hair cream','A cream for curls') RETURNING id",
        [brand.id],
      );
      // A run reads its competitors' ads by Meta page, so launching needs at least one.
      await database.query(
        "INSERT INTO brand_competitor(brand_id,name,meta_page_id,type,source) VALUES($1,'Curl Rival','123456789','direct','user')",
        [brand.id],
      );
      const {
        rows: [project],
      } = await database.query(
        "INSERT INTO studio_project(brand_id,user_id,title) VALUES($1,$2,'Q4 cream') RETURNING id",
        [brand.id, owner.id],
      );
      const {
        rows: [campaign],
      } = await database.query(
        "INSERT INTO studio_campaign(brand_id,user_id,title,goal) VALUES($1,$2,'Q4 campaign','sales') RETURNING id",
        [brand.id, owner.id],
      );
      await database.query(
        "UPDATE studio_campaign SET context=$2 WHERE id=$1",
        [
          campaign.id,
          JSON.stringify({
            markets: ["FR"],
            startDate: "2026-10-01",
            endDate: "2026-12-31",
            offer: "promotion",
            discountPercent: 20,
          }),
        ],
      );
      await database.query(
        "UPDATE studio_project SET campaign_id=$2 WHERE id=$1",
        [project.id, campaign.id],
      );
      const path = `/studio/projects/${project.id}/harness`;
      assert.equal((await call(path)).status, 401);
      assert.equal((await call(path, other.cookie)).status, 404);
      const launch = () =>
        call(path, owner.cookie, {
          method: "POST",
          body: "{}",
        });
      assert.equal((await launch()).status, 409);
      await database.query(
        "UPDATE studio_project SET product_id=$2 WHERE id=$1",
        [project.id, product.id],
      );
      const responses = await Promise.all([launch(), launch()]);
      assert.equal(
        responses[0]!.status,
        202,
        await responses[0]!.clone().text(),
      );
      const run = (await responses[0]!.json()).run;
      assert.equal(
        run.objective,
        "Q4 campaign: Sell more. Find creative angles that encourage purchases. Target market: France (FR). Campaign period: 2026-10-01 to 2026-12-31. Offer: 20% discount.",
      );
      assert.equal((await responses[1]!.json()).run.id, run.id);
      assert.equal(
        (
          await database.query(
            "SELECT count(*)::int AS count FROM creative_run",
          )
        ).rows[0].count,
        1,
      );
      assert.equal(
        (
          await database.query(
            "SELECT workflow_enabled FROM studio_project WHERE id=$1",
            [project.id],
          )
        ).rows[0].workflow_enabled,
        true,
      );
      const first = await claimRun(run.id);
      assert.ok(first);
      assert.equal(await claimRun(run.id), null);
      assert.equal(
        (await (await call(path, owner.cookie)).json()).run.activeAgent,
        "sage",
      );
      first.run.checkpoint.pending = [
        {
          type: "function_call",
          name: "consult_creative",
          call_id: "pixel-brief",
          arguments: "{}",
        },
      ];
      await saveCheckpoint(run.id, first.token, first.run.checkpoint);
      assert.equal(
        (await (await call(path, owner.cookie)).json()).run.activeAgent,
        "pixel",
      );
      first.run.checkpoint.results["pixel-brief"] = "{}";
      await saveCheckpoint(run.id, first.token, first.run.checkpoint);
      assert.equal(
        (await (await call(path, owner.cookie)).json()).run.activeAgent,
        "sage",
      );
      first.run.checkpoint.pending = [];
      first.run.checkpoint.round = 20;
      first.run.checkpoint.events.push({
        at: new Date().toISOString(),
        message: "Saved research before interruption",
      });
      await saveCheckpoint(run.id, first.token, first.run.checkpoint);
      await database.query(
        "UPDATE creative_run SET lease_until=now()-interval '1 second' WHERE id=$1",
        [run.id],
      );
      assert.equal(
        (await (await call(path, owner.cookie)).json()).run.activeAgent,
        null,
      );
      const recovered = await claimRun(run.id);
      assert.ok(recovered);
      assert.equal(
        recovered.run.checkpoint.events[0]?.message,
        "Saved research before interruption",
      );
      await assert.rejects(
        saveCheckpoint(run.id, first.token, first.run.checkpoint),
        /lease/,
      );
      assert.equal(
        (
          await call(`${path}/${run.id}/stop`, other.cookie, {
            method: "POST",
            body: "{}",
          })
        ).status,
        404,
      );
      assert.equal(
        (
          await call(`${path}/${run.id}/stop`, owner.cookie, {
            method: "POST",
            body: "{}",
          })
        ).status,
        200,
      );
      await assert.rejects(assertActive(run.id, recovered.token), /stopped/);
      assert.equal(
        (
          await call(`${path}/${run.id}/resume`, owner.cookie, {
            method: "POST",
            body: "{}",
          })
        ).status,
        200,
      );
      const resumed = await claimRun(run.id);
      assert.ok(resumed);
      assert.equal(
        resumed.run.checkpoint.round,
        0,
        "An explicit resume grants a fresh bounded turn budget",
      );
      resumed.run.checkpoint.competitorAds = [
        {
          id: "123456789",
          advertiser: "Competitor",
          text: "Curl routine",
          media: [],
          sourceUrl: "https://www.facebook.com/ads/library/?id=123456789",
          landingUrl: null,
          format: null,
          active: true,
          relevance: "Competing curl cream for the same audience",
        },
      ];
      resumed.run.checkpoint.proposals = {
        summary: "Angles",
        angles: (
          [
            ["a", "routine_identity"],
            ["b", "demonstration"],
            ["c", "comparison"],
          ] as const
        ).map(([id, family]) => ({
          id,
          family,
          title: id,
          audience: "Curls",
          problem: "Frizz",
          message: "Care",
          hook: "A routine",
          visualDirection: "Texture",
          rationale: "Research",
          hypothesis: "Qualified clicks",
          signals: [],
          hookOptions: [
            { text: "A routine", score: 5, reason: "Specific and in the buyers' words." },
            { text: "Discover our product", score: 2, reason: "Only announces the product." },
          ],
          sourceUrls: ["https://example.com/"],
        })),
      };
      await saveCheckpoint(run.id, resumed.token, resumed.run.checkpoint);
      await finishRun(run.id, resumed.token, "completed");
      // The brand's click on the test approved it, so every new angle starts approved.
      const finished = await (await call(path, owner.cookie)).json();
      assert.deepEqual(
        Object.values(finished.run.decisions).map(
          (decision) => (decision as { decision: string }).decision,
        ),
        ["approved", "approved", "approved"],
      );
      // Each approved angle gets an ad queued once; a second call queues nothing.
      assert.deepEqual(await queueAngleAds(run.id), ["a", "b", "c"]);
      assert.deepEqual(await queueAngleAds(run.id), []);
      const queued = await (await call(path, owner.cookie)).json();
      assert.deepEqual(queued.run.angleAds.a, { state: "queued" });
      for (const angleId of ["b", "c"]) {
        const response = await call(`${path}/${run.id}/review`, owner.cookie, {
          method: "POST",
          body: JSON.stringify({
            angleId,
            decision: "rejected",
            feedback: "Keep the routine idea",
          }),
        });
        assert.equal(response.status, 200, await response.clone().text());
      }
      const delivered = await (await call(path, owner.cookie)).json();
      assert.equal(delivered.run.status, "completed");
      assert.equal(delivered.run.decisions.a.decision, "approved");
      assert.equal(delivered.run.decisions.b.feedback, "Keep the routine idea");
      assert.equal(delivered.run.context, undefined);
      assert.equal(delivered.run.checkpoint, undefined);
      assert.equal(
        (
          await database.query(
            "SELECT workflow_enabled FROM studio_project WHERE id=$1",
            [project.id],
          )
        ).rows[0].workflow_enabled,
        false,
      );
      const invalid = await call(`${path}/${run.id}/review`, owner.cookie, {
        method: "POST",
        body: JSON.stringify({ angleId: "invented", decision: "approved" }),
      });
      assert.equal(invalid.status, 404);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      server.closeAllConnections();
      await database.end();
      await pool.end();
    }
  },
);
