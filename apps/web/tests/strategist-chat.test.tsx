import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { getEnv } from "fabric/node";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime.js";
import { LanguageContext } from "../app/components/providers/language-context";
import HomePromptBar from "../app/components/home/HomePromptBar";
import type { StrategistMessage, StrategistProposal } from "../lib/api/strategist";

const proposal = (id: string, title: string, status: StrategistProposal["status"] = "open"): StrategistProposal => ({
  id,
  title,
  productId: "p1",
  productName: "Fish Small Bites",
  angle: "Cheaper per meal than fresh delivery.",
  whyNow: "The team asked for a price test.",
  hypothesis: "If we show the price per meal, they switch.",
  winSignal: "More purchases than usual ads.",
  evidence: [],
  campaign: { name: "Holiday price push", goal: "launch", context: { format: "image", platforms: ["instagram"], markets: ["FR"] } },
  status,
  campaignId: null,
  createdAt: "2026-12-03T10:00:00.000Z",
});
const message = (id: string, role: StrategistMessage["role"], content: string, attached: StrategistProposal | null = null, choices: string[] = []): StrategistMessage => ({
  id,
  role,
  content,
  choices,
  proposal: attached,
  createdAt: "2026-12-03T10:00:00.000Z",
});

test("the prompt bar opens the conversation in a side panel: a reply, a revised test, a kept message when it fails, and a test set aside", async (t) => {
  const document = getEnv().document;
  const window = document.defaultView!;
  const globals = {
    window,
    self: window,
    document,
    HTMLElement: window.HTMLElement,
    Event: window.Event,
    MouseEvent: window.MouseEvent,
    getComputedStyle: window.getComputedStyle.bind(window),
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = new Map(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals))
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });

  const first = [message("m1", "brand", "a test for winter"), message("m2", "strategist", "Here is one.", proposal("old", "Winter coats"))];
  const revised = [
    message("m1", "brand", "a test for winter"),
    message("m2", "strategist", "Here is one.", proposal("old", "Winter coats", "dismissed")),
    message("m3", "brand", "make it about price"),
    message("m4", "strategist", "Revised around price.", proposal("new", "Price per meal")),
  ];
  const asking = [...revised, message("m5", "brand", "and a gift test"), message("m6", "strategist", "Which market?", null, ["France", "Belgium"])];
  let isDown = false;
  const requests: { url: string; method: string; body: string | null }[] = [];
  t.mock.method(globalThis, "fetch", async (input: unknown, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    requests.push({ url, method, body: typeof init?.body === "string" ? init.body : null });
    if (url.endsWith("/dismiss")) return Response.json({ status: "dismissed" });
    if (method === "POST" && isDown) return Response.json({ error: "Your strategist is unavailable. Please retry." }, { status: 503 });
    const sent = method === "POST" ? JSON.parse(String(init?.body)).text : null;
    return Response.json({ messages: !sent ? first : sent === "make it about price" ? revised : asking });
  });
  const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} };

  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  // The panel renders into the workspace column, as in the app layout.
  container.id = "workspace-content";
  document.body.appendChild(container);
  const root = createRoot(container);
  const text = () => container.textContent ?? "";
  const textarea = () => container.querySelector("textarea")!;
  const send = async (value: string) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")!.set!.call(textarea(), value);
      textarea().dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await act(async () => container.querySelector("form")!.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  };

  try {
    await act(async () =>
      root.render(
        <AppRouterContext.Provider value={router as never}>
          <LanguageContext.Provider value={{ language: "en", setLanguage: () => {}, t: (value) => value }}>
            <HomePromptBar brandId="brand-1" />
          </LanguageContext.Provider>
        </AppRouterContext.Provider>,
      ),
    );
    assert.ok(requests.some(({ url }) => url.endsWith("/brands/brand-1/brain/strategist/chat")));
    assert.doesNotMatch(text(), /Winter coats/, "the conversation stays out of the home");
    assert.match(text(), /Conversation\s*A test is waiting/);
    const conversation = [...container.querySelectorAll("button")].find((button) => button.textContent?.startsWith("Conversation"))!;
    await act(async () => conversation.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
    assert.ok(container.querySelector('[role="dialog"][aria-label="Your strategist"]'), "it opens in the panel");
    assert.match(text(), /Winter coats/);
    assert.match(text(), /Start this test/);
    await act(async () => window.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" })));

    // Typing "/" lists the commands; Enter completes one instead of sending.
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")!.set!.call(textarea(), "/");
      textarea().dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    assert.match(container.querySelector('[role="listbox"]')?.textContent ?? "", /\/campaign\s*Set up a campaign/);
    await act(async () => textarea().dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    assert.equal(textarea().value, "/campaign ");
    assert.equal(container.querySelector('[role="listbox"]'), null);
    assert.ok(!requests.some(({ method }) => method === "POST"), "completing a command sends nothing");

    await send("make it about price");
    const posted = requests.find(({ method, url }) => method === "POST" && url.endsWith("/chat"));
    assert.deepEqual(JSON.parse(posted!.body!), { text: "make it about price" });
    assert.equal(textarea().value, "", "a sent message leaves the bar");
    assert.match(text(), /Revised around price/);
    assert.match(text(), /Campaign · Launch a product\s*Holiday price push/, "the card shows the campaign it starts as");
    assert.match(text(), /Winter coats · Set aside/, "the revised test replaces the earlier one");
    assert.equal(container.querySelectorAll("h3").length, 1, "only the latest test can be started");

    isDown = true;
    await send("and for puppies?");
    assert.match(text(), /Your strategist is unavailable/);
    assert.equal(textarea().value, "and for puppies?", "the team's words are kept to retry");
    assert.doesNotMatch(text(), /and for puppies\?\s*Revised/);

    isDown = false;
    await send("and a gift test");
    const france = [...container.querySelectorAll('[role="group"] button')].find((button) => button.textContent === "France")!;
    await act(async () => france.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
    assert.equal(JSON.parse(requests.filter(({ method, url }) => method === "POST" && url.endsWith("/chat")).at(-1)!.body!).text, "France", "a tapped answer is sent as the reply");

    const notNow = [...container.querySelectorAll("button")].find((button) => button.textContent === "Not now")!;
    await act(async () => notNow.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
    assert.ok(requests.some(({ url, method }) => method === "POST" && url.endsWith("/proposals/new/dismiss")));
    assert.match(text(), /Price per meal · Set aside/);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
  }
});
