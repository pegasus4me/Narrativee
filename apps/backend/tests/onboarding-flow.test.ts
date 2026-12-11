import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import express from "express";
import cookieParser from "cookie-parser";
import { Pool } from "pg";

test(
  "onboarding persists workspace and brand context with completion, safe retries and account isolation",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    const url = process.env.TEST_DATABASE_URL!;
    assert.match(
      new URL(url).pathname,
      /^\/onboarding_flow_test(?:_[a-z0-9_]+)?$/,
      "Use an empty disposable onboarding_flow_test database",
    );
    process.env.LOCAL_DATABASE_URL = url;
    process.env.BETTER_AUTH_SECRET =
      "isolated-onboarding-flow-test-secret-000000000";
    process.env.BETTER_AUTH_URL = "http://localhost:3002";
    process.env.NODE_ENV = "test";

    const pool = new Pool({ connectionString: url });
    assert.equal(
      (await pool.query(`SELECT to_regclass('public."user"') AS existing`))
        .rows[0].existing,
      null,
      "Test database must be empty",
    );
    for (const name of [
      "0000_windy_toxin.sql",
      "0004_site_analysis.sql",
      "0006_brands.sql",
      "0010_brand_brain.sql",
      "0011_brand_brain_discovery.sql",
      "0019_trial_credits.sql",
      "0021_billing.sql",
      "0023_brand_products.sql",
      "0038_brand_competitors.sql",
      "0041_competitor_spying.sql",
      "0042_social_spying.sql",
      "0040_studio_asset_source.sql",
      "0024_trial_allowance.sql",
      // The readiness probe also reads the studio project and campaign tables.
      "0008_studio_projects.sql",
      "0026_studio_campaigns.sql",
    ])
      await pool.query(await readFile(`drizzle/${name}`, "utf8"));

    const { auth } = await import("../src/auth/auth");
    const { toNodeHandler } = await import("better-auth/node");
    const { onboardingRouter } = await import(
      "../src/onboarding/onboarding.routes"
    );
    const { health } = await import("../src/health");
    const { brandBrainRouter } = await import(
      "../src/Brand/brand-brain/brand-brain.routes"
    );
    const { loadBrandBrainContext } = await import(
      "../src/Brand/brand-brain/context"
    );
    const app = express();
    app.use(cookieParser());
    app.all("/api/auth/*splat", toNodeHandler(auth));
    app.use(express.json());
    app.use("/api/onboarding", onboardingRouter);
    app.use("/api/brands", brandBrainRouter);
    app.get("/api/health", health);
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}/api`;
    const call = (path: string, init: RequestInit = {}) =>
      fetch(`${base}${path}`, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3010",
          ...init.headers,
        },
      });
    const cookieOf = (response: Response) =>
      response.headers
        .getSetCookie()
        .map((item) => item.split(";")[0])
        .join("; ");

    try {
      const missingSchema = await call("/health");
      assert.equal(missingSchema.status, 503);
      assert.equal((await missingSchema.json()).status, "unavailable");
      await pool.query(
        await readFile("drizzle/0025_onboarding_profile.sql", "utf8"),
      );
      const ready = await call("/health");
      assert.equal(ready.status, 200);
      assert.equal((await ready.json()).status, "ok");

      const firstSignup = await call("/auth/sign-up/email", {
        method: "POST",
        body: JSON.stringify({
          name: "Agency Owner",
          email: `agency-${randomUUID()}@example.test`,
          password: "TestPassword123!",
        }),
      });
      assert.equal(firstSignup.status, 200, await firstSignup.clone().text());
      const firstCookie = cookieOf(firstSignup);
      const firstUserId = (await firstSignup.json()).user.id;
      const secondSignup = await call("/auth/sign-up/email", {
        method: "POST",
        body: JSON.stringify({
          name: "Another Owner",
          email: `owner-${randomUUID()}@example.test`,
          password: "TestPassword123!",
        }),
      });
      assert.equal(secondSignup.status, 200);
      const secondCookie = cookieOf(secondSignup);

      const missing = await call("/onboarding/profile", {
        headers: { Cookie: firstCookie },
      });
      assert.deepEqual(await missing.json(), { profile: null });

      const draft = await call("/onboarding/profile", {
        method: "PUT",
        headers: { Cookie: firstCookie },
        body: JSON.stringify({
          workspaceType: "agency",
          workspaceName: "North Studio",
          agencySize: "6-10",
        }),
      });
      assert.equal(draft.status, 200);
      assert.equal((await draft.json()).profile.completedAt, null);

      const invalid = await call("/onboarding/profile", {
        method: "PUT",
        headers: { Cookie: firstCookie },
        body: JSON.stringify({
          workspaceType: "small_business",
          workspaceName: "North Studio",
          agencySize: "6-10",
        }),
      });
      assert.equal(invalid.status, 400);

      const completed = await call("/onboarding/profile", {
        method: "PUT",
        headers: { Cookie: firstCookie },
        body: JSON.stringify({
          workspaceType: "agency",
          workspaceName: "North Studio",
          agencySize: "6-10",
          complete: true,
        }),
      });
      const completedAt = (await completed.json()).profile.completedAt;
      assert.ok(completedAt);

      const updatedDraft = await call("/onboarding/profile", {
        method: "PUT",
        headers: { Cookie: firstCookie },
        body: JSON.stringify({
          workspaceType: "agency",
          workspaceName: "North Studio Updated",
          agencySize: "11-25",
        }),
      });
      assert.equal(
        (await updatedDraft.json()).profile.completedAt,
        completedAt,
      );

      const other = await call("/onboarding/profile", {
        headers: { Cookie: secondCookie },
      });
      assert.deepEqual(await other.json(), { profile: null });

      const brandId = randomUUID();
      const otherBrandId = randomUUID();
      await pool.query(
        "INSERT INTO brand (id, user_id, name) VALUES ($1, $2, $3), ($4, $2, $5)",
        [brandId, firstUserId, "Fitness", otherBrandId, "Another business"],
      );
      const contextPath = `/brands/${brandId}/brain/business-context`;
      const headers = { Cookie: firstCookie };
      const initial = await call(contextPath, { headers });
      assert.deepEqual(await initial.json(), {
        ageRange: "All ages",
        customerCategory: "",
        customerProfile: "",
        expectations: "",
      });
      const context = {
        customerCategory: "Parents & families",
        ageRange: "25–34",
        customerProfile: "  Busy parents exercising at home  ",
        expectations: "Show manageable routines without guilt",
      };
      const save = await call(contextPath, {
        method: "PUT",
        headers,
        body: JSON.stringify(context),
      });
      assert.equal(save.status, 200, await save.clone().text());
      const expected = {
        ...context,
        customerProfile: context.customerProfile.trim(),
      };
      assert.deepEqual(await save.json(), expected);
      assert.deepEqual(
        await (await call(contextPath, { headers })).json(),
        expected,
      );
      assert.equal((await call(contextPath)).status, 401);
      assert.equal(
        (await call(contextPath, { headers: { Cookie: secondCookie } })).status,
        404,
      );
      assert.equal(
        (
          await call(contextPath, {
            method: "PUT",
            headers: { Cookie: secondCookie },
            body: JSON.stringify(context),
          })
        ).status,
        404,
      );
      assert.deepEqual(
        await (
          await call(`/brands/${otherBrandId}/brain/business-context`, {
            headers,
          })
        ).json(),
        {
          ageRange: "All ages",
          customerCategory: "",
          customerProfile: "",
          expectations: "",
        },
      );
      for (const invalid of [
        { ...context, ageRange: "unknown" },
        { ...context, ageRange: "All ages, 25–34" },
        { ...context, ageRange: "25–34, 25–34" },
        { ...context, customerCategory: " " },
        { ...context, customerCategory: "x".repeat(121) },
        { ...context, expectations: " " },
        { ...context, customerProfile: "x".repeat(4001) },
      ]) {
        assert.equal(
          (
            await call(contextPath, {
              method: "PUT",
              headers,
              body: JSON.stringify(invalid),
            })
          ).status,
          400,
        );
      }
      assert.deepEqual(
        await (await call(contextPath, { headers })).json(),
        expected,
      );
      const {
        customerCategory: _category,
        ageRange: _ageRange,
        ...legacyContext
      } = expected;
      const legacySave = await call(contextPath, {
        method: "PUT",
        headers,
        body: JSON.stringify(legacyContext),
      });
      assert.equal(
        legacySave.status,
        200,
        "Older clients can still save existing profiles",
      );
      assert.deepEqual(
        await (await call(contextPath, { headers })).json(),
        expected,
        "A legacy save must preserve the selected customer category and age range",
      );
      const updated = {
        ...expected,
        ageRange: "25–34, 35–44",
        expectations: "Focus on short demonstrations",
      };
      await call(contextPath, {
        method: "PUT",
        headers,
        body: JSON.stringify(updated),
      });
      await call(contextPath, {
        method: "PUT",
        headers,
        body: JSON.stringify(updated),
      });
      const stored = await pool.query(
        "SELECT * FROM brand_brain_item WHERE brand_id = $1",
        [brandId],
      );
      assert.equal(
        stored.rows.length,
        4,
        "Retries update the same four Brand Brain records",
      );
      assert.ok(
        stored.rows.every(
          (item) => item.source === "user" && item.created_by === firstUserId,
        ),
      );
      await pool.query(
        "INSERT INTO brand_brain_item (brand_id, kind, category, content) SELECT $1, 'rule', 'other', 'Later note ' || n FROM generate_series(1, 105) n",
        [brandId],
      );
      assert.deepEqual(
        (await loadBrandBrainContext(brandId)).businessContext,
        updated,
        "Customer context remains available after many newer notes",
      );
      const brain = await call(`/brands/${brandId}/brain`, { headers });
      assert.equal(
        (await brain.json()).items.filter(
          (item: { sourceKey: string | null }) =>
            item.sourceKey?.startsWith("business:"),
        ).length,
        4,
      );
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
      await pool.end();
      const { pool: authPool } = await import("../src/auth/auth");
      await authPool.end();
    }
  },
);
