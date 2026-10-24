import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { getEnv } from "fabric/node";
import { CreativePerformancePanel } from "../app/components/studio/performance";
import { LanguageContext } from "../app/components/providers/language-context";
import type { CreativePerformanceReport } from "../lib/api/meta";

const ZERO = { spend: 0, purchases: 0, purchaseValue: 0 };

test("the performance panel keeps paused ads listed and shows only the error when loading fails", async (t) => {
  const document = getEnv().document;
  const window = document.defaultView!;
  const globals = {
    window,
    self: window,
    document,
    HTMLElement: window.HTMLElement,
    Event: window.Event,
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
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
  // A linked ad that spent nothing in the selected range, e.g. paused.
  const pausedReport: CreativePerformanceReport = {
    days: 30,
    currency: "EUR",
    totals: ZERO,
    daily: [],
    creatives: [
      {
        assetId: "asset-1",
        projectId: "project-1",
        ads: 1,
        shared: false,
        metrics: ZERO,
      },
    ],
  };
  let fail = false;
  t.mock.method(globalThis, "fetch", async (input: unknown) => {
    if (!String(input).includes("/creative-performance"))
      return Response.json({ configured: true, connection: null });
    return fail
      ? Response.json({ error: "Temporarily unavailable" }, { status: 503 })
      : Response.json(pausedReport);
  });
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const render = (projectId: string) =>
    root.render(
      <LanguageContext.Provider
        value={{ language: "en", setLanguage: () => {}, t: (value) => value }}
      >
        <CreativePerformancePanel
          brandId="brand"
          scope={{ kind: "project", id: projectId }}
          creatives={[
            {
              id: "creative-1",
              name: "Summer square",
              assetId: "asset-1",
              projectId: "project-1",
              projectTitle: "Summer",
              version: 1,
              width: 1080,
              height: 1080,
              createdAt: "2026-10-01T00:00:00Z",
            },
          ]}
        />
      </LanguageContext.Provider>,
    );
  try {
    fail = true;
    await act(async () => render("project-1"));
    assert.match(container.textContent!, /Temporarily unavailable/);
    assert.doesNotMatch(
      container.textContent!,
      /Your Meta results will show here/,
    );

    fail = false;
    await act(async () => render("project-2"));
    assert.match(container.textContent!, /Summer square/);
    assert.match(container.textContent!, /No spend in this date range/);
    assert.doesNotMatch(container.textContent!, /Download a creative/);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
  }
});
