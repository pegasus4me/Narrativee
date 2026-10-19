import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Pool } from "pg";

test(
  "scan recovery preserves diagnoses and protects fresh or actively running research",
  {
    skip: !process.env.TEST_DATABASE_URL,
  },
  async () => {
    const url = process.env.TEST_DATABASE_URL!;
    assert.match(
      new URL(url).pathname,
      /^\/analysis_recovery_test_[a-z0-9_]+$/,
    );
    process.env.LOCAL_DATABASE_URL = url;
    process.env.NODE_ENV = "test";
    const database = new Pool({ connectionString: url });
    let appPool: Pool | undefined;
    try {
      assert.equal(
        (
          await database.query(
            "SELECT to_regclass('public.site_analysis') AS table_name",
          )
        ).rows[0].table_name,
        null,
      );
      for (const file of [
        "0000_windy_toxin.sql",
        "0004_site_analysis.sql",
        "0005_competitor_analysis.sql",
        "0019_trial_credits.sql",
        "0021_billing.sql",
      ])
        await database.query(await readFile(`drizzle/${file}`, "utf8"));
      const auth = await import("../src/auth/auth");
      appPool = auth.pool;
      const { recoverInterruptedScans } = await import(
        "../src/analysis/analysis.recovery"
      );
      await database.query(
        `INSERT INTO "user" (id,name,email,"emailVerified") VALUES ('scan-owner','Test','scan-owner@example.test',false)`,
      );
      await database.query(
        "INSERT INTO billing_account(user_id) VALUES ('scan-owner')",
      );
      async function scan(
        status: string,
        diagnosis: object | null,
        stale = true,
      ) {
        return (
          await database.query(
            `INSERT INTO site_analysis(user_id,url,status,progress,diagnosis,updated_at)
        VALUES ('scan-owner','https://brand.example',$1,75,$2,now() - $3::interval) RETURNING id`,
            [
              status,
              diagnosis ? JSON.stringify(diagnosis) : null,
              stale ? "1 hour" : "0 minutes",
            ],
          )
        ).rows[0].id as string;
      }
      const diagnosis = {
        companyName: "Saved brand",
        summary: "Keep this diagnosis",
      };
      const stopped = await scan("discovering_competitors", diagnosis);
      const protectedRun = await scan("discovering_competitors", diagnosis);
      const expiredRun = await scan("discovering_competitors", diagnosis);
      const protectedRetry = await scan("synthesizing", null);
      const fresh = await scan("queued", null, false);
      const incomplete = await scan("scraping", null);
      const completed = await scan("completed", diagnosis);
      const partial = await scan("discovering_competitors", diagnosis);
      const existingCandidates = [
        { name: "Saved competitor", url: "https://competitor.example" },
      ];
      await database.query(
        "UPDATE site_analysis SET competitor_candidates=$2 WHERE id=$1",
        [partial, JSON.stringify(existingCandidates)],
      );
      for (const [id, key, status, heartbeat] of [
        [stopped, `research:${stopped}`, "completed", "1 hour"],
        [expiredRun, `research:${expiredRun}`, "running", "1 hour"],
        [protectedRun, `research:${protectedRun}`, "running", "0 minutes"],
        [
          protectedRetry,
          `research:${protectedRetry}:retry:attempt`,
          "running",
          "0 minutes",
        ],
      ]) {
        await database.query(
          `INSERT INTO billable_operation(id,user_id,request_key,action,status,heartbeat_at)
        VALUES ($1,'scan-owner',$2,'research',$3,now()-$4::interval)`,
          [id, key, status, heartbeat],
        );
      }
      assert.equal(await recoverInterruptedScans(stopped), 1);
      let saved = (
        await database.query("SELECT * FROM site_analysis WHERE id=$1", [
          stopped,
        ])
      ).rows[0];
      assert.equal(saved.status, "awaiting_competitor_confirmation");
      assert.equal(saved.progress, 100);
      assert.deepEqual(saved.diagnosis, diagnosis);
      assert.deepEqual(saved.competitor_candidates, []);
      assert.match(saved.error, /Competitor research was interrupted/);
      assert.equal(
        (
          await database.query("SELECT status FROM site_analysis WHERE id=$1", [
            incomplete,
          ])
        ).rows[0].status,
        "scraping",
      );
      assert.equal(await recoverInterruptedScans(), 3);
      assert.equal(
        (
          await database.query("SELECT status FROM site_analysis WHERE id=$1", [
            expiredRun,
          ])
        ).rows[0].status,
        "awaiting_competitor_confirmation",
      );
      assert.equal(
        (
          await database.query(
            "SELECT status FROM billable_operation WHERE id=$1",
            [expiredRun],
          )
        ).rows[0].status,
        "running",
      );
      saved = (
        await database.query("SELECT * FROM site_analysis WHERE id=$1", [
          incomplete,
        ])
      ).rows[0];
      assert.equal(saved.status, "failed");
      assert.match(saved.error, /Please retry/);
      assert.deepEqual(
        (
          await database.query(
            "SELECT competitor_candidates FROM site_analysis WHERE id=$1",
            [partial],
          )
        ).rows[0].competitor_candidates,
        existingCandidates,
      );
      for (const [id, status] of [
        [protectedRun, "discovering_competitors"],
        [protectedRetry, "synthesizing"],
        [fresh, "queued"],
        [completed, "completed"],
      ])
        assert.equal(
          (
            await database.query(
              "SELECT status FROM site_analysis WHERE id=$1",
              [id],
            )
          ).rows[0].status,
          status,
        );
      assert.equal(await recoverInterruptedScans(), 0);
    } finally {
      await database.end();
      await appPool?.end();
    }
  },
);
