import assert from "node:assert/strict";
import test from "node:test";
import {
  decryptMetaToken,
  encryptMetaToken,
  exchangeMetaCode,
  MetaError,
  metaAdAccount,
  metaAdAccounts,
  metaConfig,
  metaLoginUrl,
} from "../src/meta/meta-oauth";

function configure(t: test.TestContext) {
  const values = {
    META_APP_ID: "123",
    META_APP_SECRET: "secret",
    META_LOGIN_CONFIG_ID: "456",
    ENCRYPTION_KEY: "ab".repeat(32),
    BACKEND_URL: "http://localhost:3002",
    WEB_APP_URL: "http://localhost:3010",
    NODE_ENV: "test",
  };
  const previous = new Map(
    Object.keys(values).map((key) => [key, process.env[key]]),
  );
  Object.assign(process.env, values);
  t.after(() => {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

test("Meta login uses the business configuration and exact callback; missing encryption and insecure production fail closed", (t) => {
  configure(t);
  const url = new URL(metaLoginUrl("random-state"));
  assert.equal(url.origin, "https://www.facebook.com");
  assert.equal(url.searchParams.get("state"), "random-state");
  assert.equal(url.searchParams.get("config_id"), "456");
  assert.equal(url.searchParams.get("scope"), null);
  assert.equal(url.searchParams.get("response_type"), "code");
  assert.equal(
    url.searchParams.get("redirect_uri"),
    "http://localhost:3002/api/meta/callback",
  );
  assert.ok(!url.href.includes("secret"));
  process.env.ENCRYPTION_KEY = "bad";
  assert.throws(metaConfig, MetaError);
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
  process.env.NODE_ENV = "production";
  assert.throws(metaConfig, /HTTPS/);
});

test("Meta credentials use randomized authenticated encryption bound to the brand", (t) => {
  configure(t);
  const encrypted = encryptMetaToken("private-token", "brand-one");
  assert.notEqual(encrypted, encryptMetaToken("private-token", "brand-one"));
  assert.ok(!encrypted.includes("private-token"));
  assert.equal(decryptMetaToken(encrypted, "brand-one"), "private-token");
  assert.throws(() => decryptMetaToken(encrypted, "brand-two"));
  const tampered = Buffer.from(encrypted, "base64");
  tampered[tampered.length - 1]! ^= 1;
  assert.throws(() =>
    decryptMetaToken(tampered.toString("base64"), "brand-one"),
  );
});

test("Meta exchanges tokens only server-side, verifies ads_read and exposes only profile and expiry", async (t) => {
  configure(t);
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (input: URL, init: RequestInit) => {
    calls++;
    assert.equal(input.origin, "https://graph.facebook.com");
    assert.ok(
      !input.searchParams.has("client_secret") &&
        !input.href.includes("short-token") &&
        !input.href.includes("long-token"),
    );
    assert.equal(init.redirect, "error");
    if (input.pathname.endsWith("oauth/access_token")) {
      assert.equal(init.method, "POST");
      const params = init.body as URLSearchParams;
      assert.equal(params.get("client_secret"), "secret");
      if (params.has("code")) {
        assert.equal(
          params.get("redirect_uri"),
          "http://localhost:3002/api/meta/callback",
        );
        return Response.json({ access_token: "short-token" });
      }
      assert.equal(params.get("fb_exchange_token"), "short-token");
      return Response.json({ access_token: "long-token", expires_in: 3600 });
    }
    assert.equal(
      new Headers(init.headers).get("Authorization"),
      "Bearer long-token",
    );
    assert.match(input.searchParams.get("appsecret_proof")!, /^[a-f\d]{64}$/);
    return input.pathname.endsWith("permissions")
      ? Response.json({ data: [{ permission: "ads_read", status: "granted" }] })
      : Response.json({ id: "789", name: "Meta User" });
  });
  const result = await exchangeMetaCode("code");
  assert.equal(calls, 4);
  assert.equal(result.token, "long-token");
  assert.deepEqual(result.profile, { id: "789", name: "Meta User" });
  assert.ok(result.expiresAt.getTime() > Date.now());
});

test("Meta rejects declined ads_read and never returns provider secrets in errors", async (t) => {
  configure(t);
  t.mock.method(globalThis, "fetch", async (input: URL) =>
    input.pathname.endsWith("permissions")
      ? Response.json({
          data: [{ permission: "ads_read", status: "declined" }],
        })
      : Response.json({ access_token: "secret-token", expires_in: 3600 }),
  );
  await assert.rejects(exchangeMetaCode("code"), /Allow read access/);
  for (const code of [190, 10]) {
    t.mock.method(globalThis, "fetch", async () =>
      Response.json(
        { error: { code, message: "secret-provider-details" } },
        { status: 400 },
      ),
    );
    await assert.rejects(
      metaAdAccounts("token"),
      (error: unknown) =>
        error instanceof MetaError &&
        error.status === (code === 190 ? 409 : 502) &&
        !error.message.includes("secret"),
    );
  }
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error("secret-url");
  });
  await assert.rejects(metaAdAccounts("token"), /Meta could not be reached/);
});

test("Meta accounts expose safe fields and opaque cursors without token-bearing pagination URLs", async (t) => {
  configure(t);
  t.mock.method(globalThis, "fetch", async (input: URL) => {
    assert.equal(input.searchParams.get("after"), "cursor-value");
    return Response.json({
      data: [
        {
          id: "act_123",
          name: "Shop",
          currency: "EUR",
          account_status: 1,
          timezone_name: "Europe/Paris",
          access_token: "secret",
        },
      ],
      paging: {
        next: "https://evil.test/?access_token=secret",
        cursors: { after: "next" },
      },
    });
  });
  const result = await metaAdAccounts("token", "cursor-value");
  assert.equal(result.cursor, "next");
  assert.equal(result.accounts[0]!.name, "Shop");
  assert.ok(!JSON.stringify(result).includes("secret"));
  await assert.rejects(metaAdAccount("token", "../oauth/access_token"));
});
