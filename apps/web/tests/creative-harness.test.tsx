import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { getEnv } from "fabric/node";
import CreativeHarness from "../app/components/studio/CreativeHarness";
import { LanguageContext } from "../app/components/providers/language-context";
import type { CreativeRun } from "../lib/api/harness";

test("research requires a product and preserves angle reviews after reopening", async (t) => {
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
  let run: CreativeRun | null = null;
  let reviews = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (input: unknown, init?: RequestInit) => {
      assert.equal(init?.credentials, "include");
      assert.equal(init?.cache, "no-store");
      if (String(input).endsWith("/review")) {
        reviews++;
        const { angleId, decision, feedback } = JSON.parse(String(init?.body));
        assert.equal(init?.method, "POST");
        assert.equal(angleId, "angle-1");
        assert.equal(decision, "approved");
        run = {
          ...run!,
          decisions: { [angleId]: { decision, feedback } },
          status: "completed",
        };
        return Response.json({ run });
      }
      return Response.json({
        available: true,
        run,
        campaignGoal: "sales",
        campaignId: "campaign",
      });
    },
  );
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const language = {
    language: "en" as const,
    setLanguage: () => {},
    t: (text: string) => text,
  };
  const onActiveChange = () => {};
  let studioOpenings = 0;
  const onOpenStudio = () => {
    studioOpenings++;
  };
  const render = (
    productId: string | null,
    key = "first",
    mode: "workspace" | "studio" = "workspace",
    showTeam = false,
  ) =>
    root.render(
      <LanguageContext.Provider value={language}>
        <CreativeHarness
          key={key}
          projectId="project"
          productId={productId}
          onActiveChange={onActiveChange}
          mode={mode}
          showTeam={showTeam}
          onOpenStudio={onOpenStudio}
        />
      </LanguageContext.Provider>,
    );
  const button = (label: string) =>
    Array.from(container.querySelectorAll("button")).find(
      (item) => item.textContent?.trim() === label,
    )!;
  try {
    await act(async () => render(null));
    assert.equal(container.querySelector("img"), null);
    assert.doesNotMatch(
      container.textContent!,
      /Research team|Research activity/,
    );
    await act(async () => render(null, "campaign-file", "workspace", true));
    assert.ok(container.querySelector('[aria-label="Milo: Sleeping"]'));
    assert.equal(
      container.querySelector("img")?.getAttribute("src"),
      "/agents/sage-strategist.svg",
    );
    assert.equal(button("Launch research").disabled, true);
    assert.equal(container.querySelector("textarea"), null);
    assert.match(container.textContent!, /Campaign objective: Sell more/);
    assert.match(container.textContent!, /Choose a product above/);
    run = {
      id: "run",
      activeAgent: null,
      status: "awaiting_review",
      objective: "Launch a Q4 campaign",
      productName: "Hair cream",
      events: [],
      sources: [],
      decisions: {},
      spentMicro: 7000,
      budgetMicro: 250000,
      error: null,
      proposals: {
        summary:
          "Reviewed the saved creative draft against the Black Friday sales objective and the available evidence. Four distinct directions: reduce preparation uncertainty, make the warm savory meal the hero, simplify flavor choice, and use a confirmed Black Friday offer only after commercial approval. The active Jimmy Joy ads are adjacent-category signals (convenient nutrition, price, prep, flavors), not evidence of performance. No Huel discount, dates, or market were verified; do not invent them.",
        angles: [
          {
            id: "angle-1",
            title: "Less morning effort",
            audience: "Busy shoppers",
            problem: "Slow routine",
            message: "Simplify your routine",
            hook: "Your morning, simplified",
            visualDirection: "Show the routine",
            rationale: "Observed customer concern",
            hypothesis: "Routine saves attract clicks",
            sourceUrls: ["https://example.com/research"],
          },
        ],
      },
      competitorAds: [
        {
          id: "ad-1",
          advertiser: "Curl competitor",
          text: "A simple curl routine",
          sourceUrl: "https://www.facebook.com/ads/library/?id=ad-1",
          landingUrl: null,
          format: "IMAGE",
          media: [],
          active: true,
          startedAt: "2026-10-01",
          relevance: "Competes in curly hair care in France.",
        },
      ],
      competitiveAnalysis: {
        summary:
          "The sample shows a routine-led positioning in curly hair care. Public ad records do not establish conversion performance.",
        competitors: [
          {
            advertiser: "Curl competitor",
            relationship: "direct",
            positioning:
              "Competes for people with curly hair through a simple routine.",
            observedAdIds: ["ad-1"],
            sourceUrls: ["https://www.facebook.com/ads/library/?id=ad-1"],
          },
        ],
        creativePatterns: [
          {
            pattern: "Routine simplicity",
            observation:
              "The observed ad presents the product as part of a simple routine.",
            adIds: ["ad-1"],
            sourceUrls: ["https://www.facebook.com/ads/library/?id=ad-1"],
          },
        ],
        performanceSignals: [],
        opportunities: [
          {
            opportunity: "Show product texture during use",
            rationale:
              "The available ad copy highlights routine simplicity but does not show the product experience.",
            sourceUrls: ["https://www.facebook.com/ads/library/?id=ad-1"],
          },
        ],
        limitations: [
          "Public commercial ad records do not report conversion metrics.",
        ],
      },
      competitiveCoverage: {
        score: 35,
        label: "low",
        dimensions: {
          competitorDiversity: 7,
          adSample: 8,
          visualEvidence: 0,
          marketScope: 15,
          performanceEvidence: 0,
          sourceDepth: 5,
        },
      },
    };
    await act(async () =>
      render("product", "campaign-file-with-run", "workspace", true),
    );
    // Studio opens as a side panel beside the campaign, not as a separate page.
    await act(async () => button("Open Studio")!.click());
    assert.equal(studioOpenings, 1);
    await act(async () => render("product", "workspace-run"));
    assert.doesNotMatch(
      container.textContent!,
      /Three evidence-backed directions/,
    );
    assert.equal(container.querySelector("img"), null);
    await act(async () => render("product", "review", "studio"));
    assert.match(container.textContent!, /Your creative angles are ready/);
    assert.match(container.textContent!, /Competitor creatives/);
    assert.match(container.textContent!, /Curl competitor/);
    assert.match(container.textContent!, /does not prove performance/);
    assert.match(container.textContent!, /Evidence coverage 35%/);
    assert.match(
      container.textContent!,
      /Coverage scores research completeness/,
    );
    assert.match(container.textContent!, /Routine simplicity/);
    assert.ok(
      Array.from(
        container.querySelectorAll<HTMLAnchorElement>(
          'a[href="https://www.facebook.com/ads/library/?id=ad-1"]',
        ),
      ).some((link) => link.textContent === "View in Meta Ad Library"),
    );
    const summaryDisclosure = Array.from(
      container.querySelectorAll("details"),
    ).find(
      (details) =>
        details.querySelector("summary")?.textContent === "Research summary",
    );
    assert.equal(summaryDisclosure?.querySelectorAll("li").length, 4);
    assert.match(summaryDisclosure?.textContent ?? "", /Needs confirmation/);
    assert.doesNotMatch(summaryDisclosure?.textContent ?? "", /Four \./);
    assert.equal(
      container.querySelector<HTMLAnchorElement>(
        'a[href="https://example.com/research"]',
      )?.href,
      "https://example.com/research",
    );
    await act(async () => button("Select angle").click());
    assert.equal(reviews, 1);
    assert.match(container.textContent!, /Selected/);
    await act(async () => render("product", "reopened", "studio"));
    assert.match(container.textContent!, /Review complete/);
    assert.match(container.textContent!, /Selected/);
    assert.equal(container.querySelector('[role="timer"]'), null);
    const now = Date.now();
    t.mock.timers.enable({ apis: ["Date", "setInterval"], now });
    run = {
      ...run!,
      status: "running",
      activeAgent: "pixel",
      executionStartedAt: now - 65000,
    };
    await act(async () => render("product", "pixel-working", "studio"));
    assert.equal(
      container.querySelector('[role="timer"]')?.textContent,
      "01:05",
    );
    await act(async () => t.mock.timers.tick(1000));
    assert.equal(
      container.querySelector('[role="timer"]')?.textContent,
      "01:06",
    );
    assert.ok(container.querySelector('[aria-label="Milo: Working"]'));
    const agentTimer = container.querySelector(
      '[aria-label="Milo: Working"] [role="timer"]',
    );
    assert.equal(agentTimer?.textContent, "01:06");
    assert.ok(
      agentTimer?.previousElementSibling?.classList.contains(
        "lucide-loader-circle",
      ),
    );
    assert.ok(
      container.querySelector('[aria-label="Atlas: Waiting for Milo"]'),
    );
    assert.ok(container.querySelector('img[src="/agents/pixel-creative.svg"]'));
    run = { ...run!, status: "running", activeAgent: "sage" };
    await act(async () => render("product", "sage-working", "studio"));
    assert.equal(
      container.querySelector('[role="timer"]')?.textContent,
      "01:06",
    );
    assert.ok(container.querySelector('[aria-label="Atlas: Working"]'));
    assert.ok(container.querySelector('[aria-label="Milo: Sleeping"]'));
    run = { ...run!, status: "stopped", activeAgent: "pixel" };
    await act(async () => render("product", "stopped", "studio"));
    assert.ok(container.querySelector('[aria-label="Milo: Sleeping"]'));
    assert.ok(container.querySelector('img[src="/agents/pixel-sleeping.svg"]'));
    assert.equal(container.querySelector('[role="timer"]'), null);
    run = { ...run!, status: "queued" };
    await act(async () => render("product", "queued", "workspace"));
    assert.equal(container.querySelector('[role="timer"]'), null);
    run = { ...run!, status: "running", executionStartedAt: Date.now() };
    await act(async () => render("product", "resumed", "workspace"));
    assert.equal(
      container.querySelector('[role="timer"]')?.textContent,
      "00:00",
    );
    await act(async () => t.mock.timers.tick(2000));
    assert.equal(
      container.querySelector('[role="timer"]')?.textContent,
      "00:02",
    );
    run = {
      ...run!,
      executionStartedAt: undefined,
      activeAgent: "sage",
      events: [
        {
          at: new Date(Date.now() - 90000).toISOString(),
          message: "Understanding the product and planning research",
        },
      ],
    };
    await act(async () =>
      render("product", "legacy-running", "workspace", true),
    );
    const legacyTimer = container.querySelector(
      '[aria-label="Atlas: Working"] [role="timer"]',
    );
    assert.equal(legacyTimer?.textContent, "01:30");
    assert.ok(
      legacyTimer?.previousElementSibling?.classList.contains(
        "lucide-loader-circle",
      ),
    );
  } finally {
    await act(async () => root.unmount());
    container.remove();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
