import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { getEnv } from "fabric/node";
import MetaConnection from "../app/components/workspace/MetaConnection";
import { connectMeta, getMetaAdAccounts } from "../lib/api/meta";

test("Meta requests include session cookies, paginate safely, and surface failures", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async (input: unknown, init: RequestInit) => {
      assert.equal(init.credentials, "include");
      assert.equal(init.cache, "no-store");
      const url = new URL(String(input));
      assert.match(url.pathname, /brands\/brand%2Fid\/ad-accounts$/);
      assert.equal(url.searchParams.get("cursor"), "cursor & value");
      return Response.json({ accounts: [], cursor: null });
    },
  );
  assert.deepEqual(await getMetaAdAccounts("brand/id", "cursor & value"), {
    accounts: [],
    cursor: null,
  });
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: "Meta is not configured" }, { status: 503 }),
  );
  await assert.rejects(connectMeta("brand"), /Meta is not configured/);
});

test("Meta picker retries loading, paginates, saves the selected account and disconnects", async (t) => {
  const document = getEnv().document;
  const window = document.defaultView!;
  const globals = {
    window,
    self: window,
    document,
    HTMLElement: window.HTMLElement,
    Event: window.Event,
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = new Map(
    Object.keys(globals).map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  for (const [key, value] of Object.entries(globals))
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value,
    });
  let fail = true;
  let selectedId = "";
  let disconnected = false;
  const account = (id: string) => ({
    id,
    name: id === "act_1" ? "First shop" : "Second shop",
    currency: "EUR",
    account_status: 1,
    timezone_name: "Europe/Paris",
  });
  t.mock.method(
    globalThis,
    "fetch",
    async (input: unknown, init?: RequestInit) => {
      const url = new URL(String(input));
      assert.equal(init?.credentials, "include");
      if (url.pathname.endsWith("/ad-accounts"))
        return url.searchParams.has("cursor")
          ? Response.json({ accounts: [account("act_2")], cursor: null })
          : Response.json({ accounts: [account("act_1")], cursor: "next" });
      if (init?.method === "PUT") {
        selectedId = JSON.parse(String(init.body)).accountId;
        return Response.json({ account: account(selectedId) });
      }
      if (init?.method === "DELETE") {
        disconnected = true;
        return Response.json({ disconnected: true });
      }
      return fail
        ? Response.json({ error: "Temporarily unavailable" }, { status: 502 })
        : Response.json({
            configured: true,
            connection: {
              name: "Owner",
              expired: false,
              expiresAt: "2099-01-01T00:00:00Z",
              adAccountId: null,
              adAccountName: null,
            },
          });
    },
  );
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = (label: string) =>
    Array.from(container.querySelectorAll("button")).find(
      (item) => item.textContent === label,
    )!;
  try {
    await act(async () => root.render(<MetaConnection brandId="brand" />));
    assert.match(container.textContent!, /Temporarily unavailable/);
    fail = false;
    await act(async () => button("Retry").click());
    assert.match(container.textContent!, /Connected as Owner/);
    assert.equal(button("Save ad account").disabled, true);
    await act(async () => button("Load more accounts").click());
    const select = container.querySelector("select")!;
    await act(async () => {
      select.value = "act_2";
      select.dispatchEvent(new window.Event("change", { bubbles: true }));
    });
    await act(async () => button("Save ad account").click());
    assert.equal(selectedId, "act_2");
    assert.match(container.textContent!, /Selected account: Second shop/);
    assert.match(container.textContent!, /Ad account saved/);
    await act(async () => button("Disconnect").click());
    assert.equal(disconnected, true);
    assert.equal(container.querySelector("select"), null);
    assert.ok(button("Connect Meta"));
  } finally {
    await act(async () => root.unmount());
    container.remove();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
