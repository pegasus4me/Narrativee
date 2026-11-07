import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { getEnv } from "fabric/node";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime.js";
import { LanguageContext } from "../app/components/providers/language-context";

test("campaign creation saves platforms and supported format from step one with the objective", async (t) => {
  const document = getEnv().document;
  const window = document.defaultView!;
  const globals = {
    window,
    document,
    HTMLElement: window.HTMLElement,
    HTMLInputElement: window.HTMLInputElement,
    Element: window.Element,
    Node: window.Node,
    NodeFilter: window.NodeFilter,
    DocumentFragment: window.DocumentFragment,
    MutationObserver: window.MutationObserver,
    CustomEvent: window.CustomEvent,
    Event: window.Event,
    getComputedStyle: window.getComputedStyle.bind(window),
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
  let requestBody: unknown;
  let destination = "";
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: unknown, init?: RequestInit) => {
      requestBody = JSON.parse(String(init?.body));
      return Response.json({ id: "campaign", goal: "sales" });
    },
  );
  const { default: NewCampaignDialog } = await import(
    "../app/components/studio/NewCampaignDialog"
  );
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const router = {
    push: (url: string) => {
      destination = url;
    },
  };
  const button = (label: string) =>
    Array.from(document.querySelectorAll("button")).find(
      (item) => item.textContent?.trim() === label,
    )!;
  try {
    await act(async () =>
      root.render(
        <AppRouterContext.Provider value={router as never}>
          <LanguageContext.Provider
            value={{ language: "en", setLanguage: () => {}, t: (text) => text }}
          >
            <NewCampaignDialog brandId="brand" open onOpenChange={() => {}} />
          </LanguageContext.Provider>
        </AppRouterContext.Provider>,
      ),
    );
    assert.equal(
      document.querySelectorAll('input[name="campaign-goal"]').length,
      0,
    );
    assert.equal(
      document.querySelector<HTMLInputElement>('input[value="image"]')!.checked,
      true,
    );
    assert.equal(
      document.querySelector<HTMLInputElement>('input[value="video"]')!
        .disabled,
      true,
    );
    const input = document.querySelector<HTMLInputElement>("#campaign-name")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value",
      )!.set!.call(input, "Q4 haircare");
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    assert.equal(button("Continue").disabled, true);
    const dropdown = document.querySelector("details")!;
    assert.equal(dropdown.open, false);
    await act(async () => document.querySelector("summary")!.click());
    assert.equal(dropdown.open, true);
    const tiktok = document.querySelector<HTMLInputElement>(
      'input[value="tiktok"]',
    )!;
    assert.equal(tiktok.disabled, true);
    await act(async () => tiktok.click());
    assert.equal(tiktok.checked, false);
    await act(async () =>
      document
        .querySelector<HTMLInputElement>('input[value="facebook"]')!
        .click(),
    );
    assert.equal(button("Continue").disabled, false);
    await act(async () => button("Continue").click());
    assert.equal(requestBody, undefined);
    assert.equal(button("Create campaign").disabled, true);
    assert.equal(document.querySelectorAll('input[type="radio"]').length, 4);
    assert.equal(document.querySelector("textarea"), null);
    await act(async () =>
      document.querySelector<HTMLInputElement>('input[value="sales"]')!.click(),
    );
    async function select(label: string, value: string) {
      const field = document.querySelector(
        `select[aria-label="${label}"]`,
      ) as unknown as HTMLSelectElement;
      await act(async () => {
        field.value = value;
        field.dispatchEvent(new window.Event("change", { bubbles: true }));
      });
    }
    async function enter(label: string, value: string) {
      const field = document.querySelector<HTMLInputElement>(
        `input[aria-label="${label}"]`,
      )!;
      await act(async () => {
        Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          "value",
        )!.set!.call(field, value);
        field.dispatchEvent(new window.Event("input", { bubbles: true }));
      });
    }
    await select("Target market", "FR");
    await select("Target market", "DE");
    await enter("Start date", "2026-10-01");
    await enter("End date", "2026-12-31");
    await select("Offer", "promotion");
    await enter("Discount percentage (optional)", "20");
    await act(async () => button("Back").click());
    assert.equal(
      document.querySelector<HTMLInputElement>("#campaign-name")!.value,
      "Q4 haircare",
    );
    // A campaign targets one platform: choosing Facebook leaves Instagram unchecked.
    for (const [platform, checked] of [
      ["facebook", true],
      ["instagram", false],
    ] as const)
      assert.equal(
        document.querySelector<HTMLInputElement>(`input[value="${platform}"]`)!
          .checked,
        checked,
      );
    assert.equal(
      document.querySelector("summary")!.textContent?.trim(),
      "Facebook",
    );
    assert.equal(
      document.querySelector<HTMLInputElement>('input[value="tiktok"]')!
        .checked,
      false,
    );
    await act(async () => button("Continue").click());
    assert.equal(
      document.querySelector<HTMLInputElement>('input[value="sales"]')!.checked,
      true,
    );
    await act(async () => button("Create campaign").click());
    assert.deepEqual(requestBody, {
      brandId: "brand",
      title: "Q4 haircare",
      goal: "sales",
      context: {
        platforms: ["facebook"],
        format: "image",
        markets: ["FR", "DE"],
        startDate: "2026-10-01",
        endDate: "2026-12-31",
        offer: "promotion",
        discountPercent: 20,
      },
    });
    assert.equal(destination, "/workspace/campaigns/campaign");
    assert.equal(
      document.querySelector<HTMLInputElement>("#campaign-name")!.value,
      "",
    );
    assert.equal(
      document.querySelectorAll('input[name="campaign-platforms"]:checked')
        .length,
      0,
    );
    assert.equal(
      document.querySelector<HTMLInputElement>('input[value="image"]')!.checked,
      true,
    );
  } finally {
    await act(async () => root.unmount());
    await new Promise((resolve) => setTimeout(resolve, 100));
    container.remove();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
