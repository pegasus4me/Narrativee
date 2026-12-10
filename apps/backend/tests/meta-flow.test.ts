import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import express from "express";
import cookieParser from "cookie-parser";
import { Pool } from "pg";

test(
  "Meta OAuth binds user/browser/brand, consumes state once, encrypts credentials, verifies accounts and disconnects",
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const url = process.env.TEST_DATABASE_URL!;
    assert.match(new URL(url).pathname, /^\/meta_flow_test_[a-z0-9_]+$/);
    process.env.LOCAL_DATABASE_URL = url;
    Object.assign(process.env, {
      META_APP_ID: "123",
      META_APP_SECRET: "secret",
      META_LOGIN_CONFIG_ID: "456",
      ENCRYPTION_KEY: "ab".repeat(32),
      BACKEND_URL: "http://localhost:3002",
      WEB_APP_URL: "http://localhost:3010",
      NODE_ENV: "test",
    });
    const database = new Pool({ connectionString: url });
    for (const name of [
      "0000_windy_toxin.sql",
      "0004_site_analysis.sql",
      "0006_brands.sql",
      "0038_brand_competitors.sql",
      "0041_competitor_spying.sql",
      "0042_social_spying.sql",
      "0019_trial_credits.sql",
    ])
      await database.query(await readFile(`drizzle/${name}`, "utf8"));
    const { auth, pool } = await import("../src/auth/auth");
    const { toNodeHandler } = await import("better-auth/node");
    const { metaRouter } = await import("../src/meta/meta.routes");
    const app = express();
    app.use(cookieParser());
    app.all("/api/auth/*splat", toNodeHandler(auth));
    app.use(express.json());
    app.use("/api/meta", metaRouter);
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}/api`;
    const realFetch = globalThis.fetch;
    const call = (path: string, cookie = "", init: RequestInit = {}) =>
      realFetch(`${base}${path}`, {
        ...init,
        redirect: "manual",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3010",
          Cookie: cookie,
          ...init.headers,
        },
      });
    const cookieOf = (response: Response) =>
      response.headers
        .getSetCookie()
        .map((item) => item.split(";")[0])
        .join("; ");
    let providerCalls = 0;
    let rejectAccount = false;
    let pauseExchange: (() => Promise<void>) | undefined;
    t.mock.method(
      globalThis,
      "fetch",
      async (input: URL, init: RequestInit) => {
        assert.equal(input.origin, "https://graph.facebook.com");
        providerCalls++;
        if (input.pathname.endsWith("oauth/access_token")) {
          if (pauseExchange) {
            const pause = pauseExchange;
            pauseExchange = undefined;
            await pause();
          }
          return Response.json({
            access_token: "private-meta-token",
            expires_in: 3600,
          });
        }
        assert.equal(
          new Headers(init.headers).get("Authorization"),
          "Bearer private-meta-token",
        );
        if (input.pathname.endsWith("me/permissions"))
          return Response.json({
            data: [{ permission: "ads_read", status: "granted" }],
          });
        if (input.pathname.endsWith("/me"))
          return Response.json({ id: "12345", name: "Owner" });
        const account = {
          id: "act_10",
          name: "Shop",
          currency: "EUR",
          account_status: 1,
          timezone_name: "Europe/Paris",
        };
        if (input.pathname.endsWith("adaccounts"))
          return Response.json({ data: [account] });
        return rejectAccount
          ? Response.json(
              { error: { code: 10, message: "private-details" } },
              { status: 400 },
            )
          : Response.json(account);
      },
    );
    try {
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
          cookie: cookieOf(response),
          id: (await response.json()).user.id as string,
        };
      }
      const owner = await signup("owner@example.test");
      const other = await signup("other@example.test");
      const brandId = (
        await database.query(
          "INSERT INTO brand (user_id,name) VALUES ($1,'Shop') RETURNING id",
          [owner.id],
        )
      ).rows[0].id;
      const path = `/meta/brands/${brandId}`;
      const missingSchema = await call(path, owner.cookie);
      assert.equal(missingSchema.status, 503);
      const setupError = await missingSchema.text();
      assert.match(setupError, /apply the database migrations/);
      assert.ok(!setupError.includes("meta_connection"));
      for (let replay = 0; replay < 2; replay++)
        await database.query(
          await readFile("drizzle/0029_meta_oauth.sql", "utf8"),
        );
      // Disconnecting also clears the creative attribution tables, so they must exist.
      for (const name of [
        "0008_studio_projects.sql",
        "0012_studio_canvas.sql",
        "0033_creative_attribution.sql",
        "0034_creative_image_insights.sql",
      ])
        await database.query(await readFile(`drizzle/${name}`, "utf8"));
      assert.equal((await call(path)).status, 401);
      assert.equal((await call(path, other.cookie)).status, 404);
      assert.equal(
        (await call(`${path}/connect`, other.cookie, { method: "POST" }))
          .status,
        404,
      );
      assert.equal(
        (
          await call(`${path}/connect`, owner.cookie, {
            method: "POST",
            headers: { Origin: "https://evil.test" },
          })
        ).status,
        403,
      );
      async function start(returnTo?: "onboarding") {
        const response = await call(`${path}/connect`, owner.cookie, {
          method: "POST",
          ...(returnTo && { body: JSON.stringify({ returnTo }) }),
        });
        assert.equal(response.status, 200);
        assert.match(response.headers.get("set-cookie")!, /HttpOnly/);
        assert.match(response.headers.get("set-cookie")!, /SameSite=Lax/);
        const state = new URL((await response.json()).url).searchParams.get(
          "state",
        )!;
        const row = (
          await database.query("SELECT state_hash FROM meta_oauth_state")
        ).rows[0];
        assert.notEqual(row.state_hash, state);
        return { state, cookie: `${owner.cookie}; ${cookieOf(response)}` };
      }
      let pending = await start();
      const callback = () =>
        `/meta/callback?${new URLSearchParams({ state: pending.state, code: "code" })}`;
      assert.equal((await call(callback(), owner.cookie)).status, 400);
      assert.equal(
        (
          await call(
            callback(),
            `${other.cookie}; narrativee_meta_state=${pending.state}`,
          )
        ).status,
        400,
      );
      assert.equal(providerCalls, 0);
      const success = await call(callback(), pending.cookie);
      assert.equal(success.status, 303);
      assert.match(success.headers.get("location")!, /meta=connected/);
      assert.equal((await call(callback(), pending.cookie)).status, 400);
      assert.equal(providerCalls, 4);
      const stored = (await database.query("SELECT * FROM meta_connection"))
        .rows[0];
      assert.ok(!stored.encrypted_access_token.includes("private-meta-token"));
      const status = await call(path, owner.cookie);
      assert.ok(!(await status.text()).includes("token"));
      assert.equal(
        (await call(`${path}/ad-accounts`, other.cookie)).status,
        404,
      );
      assert.equal(
        (await call(`${path}/ad-accounts`, owner.cookie)).status,
        200,
      );
      rejectAccount = true;
      assert.equal(
        (
          await call(`${path}/ad-account`, owner.cookie, {
            method: "PUT",
            body: JSON.stringify({ accountId: "act_10" }),
          })
        ).status,
        502,
      );
      assert.equal(
        (await database.query("SELECT ad_account_id FROM meta_connection"))
          .rows[0].ad_account_id,
        null,
      );
      rejectAccount = false;
      assert.equal(
        (
          await call(`${path}/ad-account`, owner.cookie, {
            method: "PUT",
            body: JSON.stringify({ accountId: "act_10" }),
          })
        ).status,
        200,
      );
      assert.equal(
        (await database.query("SELECT ad_account_id FROM meta_connection"))
          .rows[0].ad_account_id,
        "act_10",
      );
      pending = await start();
      const cancelled = await call(
        `/meta/callback?${new URLSearchParams({ state: pending.state, error: "access_denied" })}`,
        pending.cookie,
      );
      assert.match(cancelled.headers.get("location")!, /meta=cancelled/);
      assert.match(cancelled.headers.get("location")!, /\/workspace\/integrations\?/);
      pending = await start("onboarding");
      const fromOnboarding = await call(
        `/meta/callback?${new URLSearchParams({ state: pending.state, error: "access_denied" })}`,
        pending.cookie,
      );
      assert.match(
        fromOnboarding.headers.get("location")!,
        /\/workspace\/onboarding\?.*meta=cancelled/,
      );
      assert.equal(
        (await database.query("SELECT ad_account_id FROM meta_connection"))
          .rows[0].ad_account_id,
        "act_10",
      );
      pending = await start();
      await database.query(
        "UPDATE meta_oauth_state SET expires_at = now() - interval '1 second'",
      );
      assert.equal((await call(callback(), pending.cookie)).status, 400);
      pending = await start();
      assert.equal(
        (await call(path, other.cookie, { method: "DELETE" })).status,
        404,
      );
      delete process.env.ENCRYPTION_KEY;
      assert.equal(
        (await call(path, owner.cookie, { method: "DELETE" })).status,
        200,
      );
      assert.equal((await call(callback(), pending.cookie)).status, 400);
      assert.equal(
        (await database.query("SELECT * FROM meta_connection")).rowCount,
        0,
      );
      assert.equal(
        (await database.query("SELECT * FROM meta_oauth_state")).rowCount,
        0,
      );
      process.env.ENCRYPTION_KEY = "ab".repeat(32);
      pending = await start();
      let signalExchange!: () => void;
      let resumeExchange!: () => void;
      const exchangeStarted = new Promise<void>((resolve) => {
        signalExchange = resolve;
      });
      const resume = new Promise<void>((resolve) => {
        resumeExchange = resolve;
      });
      pauseExchange = async () => {
        signalExchange();
        await resume;
      };
      const inFlight = call(callback(), pending.cookie);
      await exchangeStarted;
      assert.equal(
        (await call(path, owner.cookie, { method: "DELETE" })).status,
        200,
      );
      resumeExchange();
      assert.match((await inFlight).headers.get("location")!, /meta=failed/);
      assert.equal(
        (await database.query("SELECT * FROM meta_connection")).rowCount,
        0,
      );
      for (const table of ["meta_connection", "meta_oauth_state"])
        assert.equal(
          (
            await database.query(
              "SELECT relrowsecurity FROM pg_class WHERE oid=$1::regclass",
              [table],
            )
          ).rows[0].relrowsecurity,
          true,
        );
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await database.end();
      await pool.end();
    }
  },
);
