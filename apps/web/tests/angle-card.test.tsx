import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { getEnv } from "fabric/node";
import { LanguageContext } from "../app/components/providers/language-context";
import AngleCard from "../app/components/studio/research/AngleCard";
import type { CreativeAngle, CreativeRun } from "../lib/api/harness";

const angle: CreativeAngle = {
  id: "beef",
  title: "Real beef, nothing else",
  audience: "Active dog owners",
  problem: "Kibble feels fake",
  message: "Air-dried beef in every bite",
  hook: "Just beef. Really.",
  visualDirection: "Dog mid-run",
  rationale: "Owners ask for real meat",
  hypothesis: "A single-ingredient hook lifts CTR",
  sourceUrls: ["https://ads/1"],
  hookOptions: [
    { text: "Just beef. Really.", score: 5, reason: "One-word proof in the buyers' words." },
    { text: "New Beef Recipe", score: 2, reason: "Only announces the product." },
  ],
  signals: [
    { kind: "customer", label: "Ingredients", detail: "Finally real meat", url: "https://ig/p/1" },
    { kind: "trend", label: "air dried dog food", detail: "+150%", url: null },
  ],
};
const run = (status: NonNullable<CreativeRun["angleAds"]>[string]) =>
  ({
    competitorAds: [{ id: "1", advertiser: "Open Farm", text: "", sourceUrl: "https://ads/1", landingUrl: null, format: "IMAGE", media: [], active: true, relevance: "" }],
    angleAds: { beef: status },
  }) as unknown as CreativeRun;

test("an angle card shows what it rests on, where its ad stands, and retries a failed ad", async () => {
  const document = getEnv().document;
  const window = document.defaultView!;
  const globals = { window, document, HTMLElement: window.HTMLElement, MouseEvent: window.MouseEvent, IS_REACT_ACT_ENVIRONMENT: true };
  const previous = new Map(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals))
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  let retries = 0;
  const render = (current: CreativeRun) =>
    act(async () =>
      root.render(
        <LanguageContext.Provider value={{ language: "en", setLanguage: () => {}, t: (value) => value }}>
          <AngleCard angle={angle} run={current} busy={false} onRetryAds={() => retries++} />
        </LanguageContext.Provider>,
      ),
    );
  const text = () => container.textContent ?? "";
  try {
    await render(run({ state: "failed", error: "The image prompt is 9000 bytes; the limit is 16000" }));
    assert.match(text(), /Your customers · Ingredients/);
    assert.match(text(), /Finally real meat/);
    assert.match(text(), /Rising search “air dried dog food” · \+150%/);
    assert.match(text(), /Competitor ad Open Farm/);
    assert.match(text(), /the limit is 16000/);
    assert.doesNotMatch(text(), /Select angle|Generate creatives/);
    assert.match(text(), /Hooks considered \(2\)/);
    assert.match(text(), /“Just beef\. Really\.”5\/5Used in the ad/);
    assert.match(text(), /Only announces the product/);
    const retry = [...container.querySelectorAll("button")].find((b) => b.textContent === "Try again")!;
    await act(async () => retry.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
    assert.equal(retries, 1);

    await render(run({ state: "done", basedOn: ["Open Farm"] }));
    assert.match(text(), /Ad ready in your library\s*· Styled after Open Farm/);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    for (const [key, descriptor] of previous)
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
  }
});
