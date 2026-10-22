import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { getEnv } from "fabric/node";
import MetaPerformanceStatus from "../app/components/studio/MetaPerformanceStatus";
import { LanguageContext } from "../app/components/providers/language-context";
import type { MetaConnectionStatus } from "../lib/api/meta";

test("campaign Meta status reflects connection, account selection, expiry, errors and brand changes", async (t) => {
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
  const connection = {
    name: "Owner",
    expiresAt: "2099-01-01T00:00:00Z",
    expired: false,
    adAccountId: "act_123",
    adAccountName: "My shop",
  };
  let status: MetaConnectionStatus = { configured: true, connection };
  let fail = false;
  let requestedBrand = "";
  let resolvePending: ((response: Response) => void) | undefined;
  t.mock.method(
    globalThis,
    "fetch",
    async (input: unknown, init?: RequestInit) => {
      assert.equal(init?.credentials, "include");
      assert.equal(init?.cache, "no-store");
      requestedBrand = new URL(String(input)).pathname.split("/").at(-1)!;
      if (requestedBrand === "pending")
        return new Promise<Response>((resolve) => {
          resolvePending = resolve;
        });
      return fail
        ? Response.json({ error: "Temporarily unavailable" }, { status: 503 })
        : Response.json(status);
    },
  );
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const render = (brandId = "brand") =>
    root.render(
      <LanguageContext.Provider
        value={{ language: "en", setLanguage: () => {}, t: (value) => value }}
      >
        <MetaPerformanceStatus key={brandId} brandId={brandId} />
      </LanguageContext.Provider>,
    );
  const refresh = () =>
    act(async () => {
      window.dispatchEvent(new window.Event("focus"));
    });
  try {
    await act(async () => render());
    assert.equal(requestedBrand, "brand");
    assert.match(container.textContent!, /Meta connected · My shop/);
    assert.doesNotMatch(
      container.textContent!,
      /Waiting for Meta connection|linked to a Meta ad/,
    );
    assert.equal(
      container.querySelector("a")?.getAttribute("href"),
      "/workspace/integrations",
    );
    status = {
      configured: true,
      connection: { ...connection, adAccountId: null, adAccountName: null },
    };
    await refresh();
    assert.match(container.textContent!, /Meta connected/);
    assert.match(
      container.textContent!,
      /Choose an ad account in Integrations/,
    );
    status = { configured: true, connection: { ...connection, expired: true } };
    await refresh();
    assert.match(container.textContent!, /Meta connection expired/);
    assert.doesNotMatch(container.textContent!, /Meta connected/);
    status = { configured: true, connection: null };
    await refresh();
    assert.match(container.textContent!, /Meta not connected/);
    fail = true;
    await refresh();
    assert.match(
      container.querySelector('[role="alert"]')!.textContent!,
      /Could not check Meta connection/,
    );
    assert.doesNotMatch(container.textContent!, /Meta not connected/);
    fail = false;
    status = { configured: true, connection };
    await act(async () => container.querySelector("button")!.click());
    assert.match(container.textContent!, /Meta connected · My shop/);
    await act(async () => render("pending"));
    assert.match(container.textContent!, /Checking Meta connection/);
    assert.doesNotMatch(container.textContent!, /My shop/);
    status = { configured: false, connection: null };
    await act(async () => render("another-brand"));
    assert.equal(requestedBrand, "another-brand");
    await act(async () =>
      resolvePending!(Response.json({ configured: true, connection })),
    );
    assert.match(container.textContent!, /Meta connection is not configured/);
    assert.doesNotMatch(container.textContent!, /My shop/);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
