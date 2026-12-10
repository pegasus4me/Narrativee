import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { getEnv } from "fabric/node";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime.js";
import { LanguageContext } from "../app/components/providers/language-context";
import StrategistBlock from "../app/components/home/StrategistBlock";
import type { StrategistProposal, StrategistState } from "../lib/api/strategist";

const proposal = (id: string, title: string): StrategistProposal => ({
  id,
  title,
  productId: "p1",
  productName: "Fish Small Bites",
  angle: "Fish sized for small dogs.",
  whyNow: "Open Farm and The Honest Kitchen push fish recipes.",
  hypothesis: "If we show it, they buy.",
  winSignal: "A better click rate than the brand's usual ads.",
  evidence: [
    { eventId: "ads:1", feed: "competitors", source: "meta", label: "Meta Ad Library · Open Farm launched 18 new ads", url: "https://www.facebook.com/ads/library/?id=1" },
  ],
  status: "open",
  campaign: null,
  campaignId: null,
  createdAt: "2026-12-03T10:00:00.000Z",
});

const STATE: StrategistState = {
  review: {
    note: "Competitors push fish while owners worry about homemade food.",
    strategy: { summary: "Small dogs first.", learnings: ["Owners want small pieces."], watching: ["Homemade food worries."] },
    at: new Date(Date.now() - 2 * 3_600_000).toISOString(),
  },
  proposals: [proposal("fish", "Fish benefits in small bites"), proposal("other", "Another test")],
};

test("the strategist block shows its read and proposals, sets one aside, and starts one into its creative with research", async (t) => {
  const document = getEnv().document;
  const window = document.defaultView!;
  const globals = {
    window,
    self: window,
    document,
    HTMLElement: window.HTMLElement,
    Event: window.Event,
    MouseEvent: window.MouseEvent,
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = new Map(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals))
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });

  let state: StrategistState | { error: string } = STATE;
  let status = 200;
  const requests: { url: string; method: string; body: string | null }[] = [];
  t.mock.method(globalThis, "fetch", async (input: unknown, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    requests.push({ url, method, body: typeof init?.body === "string" ? init.body : null });
    if (url.endsWith("/dismiss")) return Response.json({ status: "dismissed" });
    if (url.endsWith("/start")) return Response.json({ campaignId: "c1", projectId: "pr1", brief: "Test: Fish." }, { status: 201 });
    if (url.includes("/harness/message")) return Response.json({ run: { id: "r1" } }, { status: 202 });
    return Response.json(state, { status });
  });
  const pushed: string[] = [];
  const router = { push: (url: string) => pushed.push(url), replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} };

  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const render = (brandId: string) =>
    root.render(
      <AppRouterContext.Provider value={router as never}>
        <LanguageContext.Provider value={{ language: "en", setLanguage: () => {}, t: (value) => value }}>
          <StrategistBlock brandId={brandId} />
        </LanguageContext.Provider>
      </AppRouterContext.Provider>,
    );
  const text = () => container.textContent ?? "";
  const click = async (label: string, within: Element = container) => {
    const button = [...within.querySelectorAll("button")].find((element) => element.textContent === label);
    assert.ok(button, `${label} exists`);
    await act(async () => button.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
  };
  const card = (title: string) => [...container.querySelectorAll("li")].find((item) => item.querySelector("h3")?.textContent === title)!;

  try {
    await act(async () => render("brand-1"));
    assert.ok(requests.some(({ url }) => url.endsWith("/brands/brand-1/brain/strategist")));
    assert.match(text(), /Reviewed 2 hours ago/);
    assert.match(text(), /Competitors push fish while owners worry/);
    assert.match(text(), /Fish benefits in small bites/);
    assert.match(text(), /Open Farm launched 18 new ads/);
    assert.match(text(), /A win:\s*A better click rate/);
    assert.match(text(), /Your strategy/);

    await click("Not now", card("Another test"));
    assert.ok(requests.some(({ url, method }) => method === "POST" && url.endsWith("/proposals/other/dismiss")));
    assert.doesNotMatch(text(), /Another test/);

    await click("Start this test", card("Fish benefits in small bites"));
    assert.ok(requests.some(({ url, method }) => method === "POST" && url.endsWith("/proposals/fish/start")));
    const research = requests.find(({ url }) => url.includes("/studio/projects/pr1/harness/message"));
    assert.deepEqual(JSON.parse(research!.body!), { text: "Test: Fish." }, "the brief starts the research");
    assert.deepEqual(pushed, ["/workspace/campaigns/c1/creatives/pr1"]);

    state = { review: null, proposals: [] };
    await act(async () => render("brand-2"));
    assert.match(text(), /reviews your brand every morning/);
    assert.doesNotMatch(text(), /Your strategy/);

    state = { error: "Brand not found" };
    status = 404;
    await act(async () => render("brand-3"));
    assert.match(text(), /Brand not found/);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
  }
});
