import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import React, { act } from "react";
import { getEnv } from "fabric/node";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime.js";
import { SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime.js";
import { LanguageContext } from "../app/components/providers/language-context";
import OnboardingPage from "../app/workspace/onboarding/page";

const brand = { id: "brand-one", name: "Acme", url: null, provisional: false };
const profile = {
  workspaceType: "agency",
  workspaceName: "North Studio",
  agencySize: "6-10",
  completedAt: null,
};
const context = {
  customerCategory: "Broad audience",
  ageRange: "All ages",
  customerProfile: "New customers",
  expectations: "Create launch ads",
};

async function setup(t: TestContext, fetcher: typeof fetch, query = "") {
  const document = getEnv().document;
  const window = document.defaultView!;
  const globals = {
    window,
    self: window,
    document,
    HTMLElement: window.HTMLElement,
    Event: window.Event,
    CustomEvent: window.CustomEvent,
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
  t.mock.method(
    globalThis,
    "fetch",
    (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const path = new URL(String(input)).pathname;
      if (path.endsWith("/brain"))
        return Promise.resolve(
          Response.json({ items: [], assets: [], products: [] }),
        );
      if (path.includes("/meta/brands/"))
        return Promise.resolve(
          Response.json({ configured: true, connection: null }),
        );
      if (path.endsWith("/brain/sync"))
        return Promise.resolve(Response.json({ imported: 0, warnings: [] }));
      return fetcher(input, init);
    },
  );
  t.mock.method(window.history, "replaceState", () => {});
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const redirects: string[] = [];
  const router = {
    bfcacheId: "onboarding",
    back() {},
    forward() {},
    refresh() {},
    hmrRefresh() {},
    push() {},
    replace(url: string) {
      redirects.push(url);
    },
    prefetch: async () => {},
  };
  const render = async (nextQuery = query) =>
    act(async () =>
      root.render(
        <AppRouterContext.Provider value={router}>
          <SearchParamsContext.Provider value={new URLSearchParams(nextQuery)}>
            <LanguageContext.Provider
              value={{ language: "en", setLanguage() {}, t: (text) => text }}
            >
              <OnboardingPage />
            </LanguageContext.Provider>
          </SearchParamsContext.Provider>
        </AppRouterContext.Provider>,
      ),
    );
  await render();
  t.after(async () => {
    await act(async () => root.unmount());
    container.remove();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  });
  const find = <T extends Element = HTMLElement>(selector: string) => {
    const element = container.querySelector<T>(selector);
    assert.ok(element, `Missing ${selector}`);
    return element;
  };
  const button = (label: string) => {
    const element = [...container.querySelectorAll("button")].find(
      (item) => item.textContent?.trim() === label && !item.closest("[hidden]"),
    );
    assert.ok(element, `Missing button: ${label}`);
    return element;
  };
  const click = async (element: HTMLElement) =>
    act(async () => element.click());
  const fill = async (selector: string, value: string) => {
    const element = find<HTMLInputElement | HTMLTextAreaElement>(selector);
    const prototype =
      element.tagName === "TEXTAREA"
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    await act(async () => {
      Object.getOwnPropertyDescriptor(prototype, "value")!.set!.call(
        element,
        value,
      );
      element.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
  };
  const submit = async () =>
    act(async () => {
      find("form:not([hidden] form)").dispatchEvent(
        new window.Event("submit", { bubbles: true, cancelable: true }),
      );
    });
  return { container, find, button, click, fill, submit, redirects, render };
}

test("onboarding guides business setup, retains answers on Back and retries failed saves", async (t) => {
  const requests: Array<{ path: string; body: Record<string, unknown> }> = [];
  let failSave = true;
  const ui = await setup(t, async (input, init) => {
    const path = new URL(String(input)).pathname;
    if (init?.body)
      requests.push({ path, body: JSON.parse(String(init.body)) });
    if (path.endsWith("/onboarding/profile")) {
      if (init?.method === "PUT")
        return failSave
          ? Response.json({ error: "Please retry saving" }, { status: 500 })
          : Response.json({ profile });
      return Response.json({ profile: null });
    }
    if (path.endsWith("/brands"))
      return Response.json(init?.method === "POST" ? brand : []);
    if (path.endsWith("/business-context"))
      return Response.json(
        init?.method === "PUT" ? JSON.parse(String(init.body)) : context,
      );
    throw new Error(`Unexpected request: ${path}`);
  });
  assert.equal(ui.button("Continue").disabled, true);
  await ui.click(ui.find('input[value="small_business"]'));
  await ui.click(ui.button("Continue"));
  assert.match(ui.find("h1").textContent!, /Give your workspace a name/);
  await ui.fill('input[maxlength="120"]', "Acme");
  await ui.submit();
  assert.match(ui.find('[role="alert"]').textContent!, /Please retry saving/);
  assert.match(ui.find("h1").textContent!, /Give your workspace a name/);
  failSave = false;
  await ui.submit();
  assert.match(ui.find("h1").textContent!, /Let’s get to know your brand/);
  await ui.click(ui.button("Back"));
  assert.equal(
    ui.find<HTMLInputElement>('input[maxlength="120"]').value,
    "Acme",
  );
  await ui.click(ui.button("Back"));
  assert.equal(
    ui.find<HTMLInputElement>('input[value="small_business"]').checked,
    true,
  );
  await ui.click(ui.button("Continue"));
  await ui.submit();
  await ui.click(ui.button("No website yet"));
  await ui.fill("#onboarding-brand", "Acme");
  await ui.submit();
  assert.match(ui.find("h1").textContent!, /Let’s get to know your brand/);
  assert.ok(ui.find('[aria-label="Your products"]'));
  await ui.click(ui.button("Continue"));
  assert.match(ui.find("h1").textContent!, /Connect your Meta ad account/);
  assert.ok(ui.button("Connect Meta Ads"));
  await ui.click(ui.button("Continue"));
  assert.match(
    ui.find("h1").textContent!,
    /What do you want to achieve with Narrativee/,
  );
  assert.equal(ui.button("Continue").disabled, true);
  await ui.click(ui.find('input[value="Create ads that convert"]'));
  await ui.click(ui.find('input[value="Grow my brand"]'));
  await ui.click(ui.find('input[value="Create ads that convert"]'));
  await ui.click(ui.button("Back"));
  await ui.click(ui.button("Continue"));
  assert.equal(
    ui.find<HTMLInputElement>('input[value="Grow my brand"]').checked,
    true,
  );
  assert.equal(
    ui.find<HTMLInputElement>('input[value="Create ads that convert"]').checked,
    false,
  );
  await ui.click(ui.button("Continue"));
  assert.match(ui.find("h1").textContent!, /Who are you creating for/);
  assert.deepEqual(requests[0]!.body, {
    workspaceType: "small_business",
    workspaceName: "Acme",
    agencySize: null,
    complete: false,
  });
  const creation = requests.find(({ path }) => path.endsWith("/brands"))!;
  assert.equal(creation.body.name, "Acme");
  assert.equal(creation.body.url, undefined);
  await ui.fill(
    'textarea[aria-label="Additional goals and notes"]',
    "Keep this answer when I go back",
  );
  await ui.click(ui.button("Back"));
  await ui.click(ui.button("Continue"));
  assert.equal(
    ui.find<HTMLTextAreaElement>("textarea").value,
    "Keep this answer when I go back",
  );
  assert.match(
    ui.find('[aria-current="step"]').getAttribute("aria-label")!,
    /^6\./,
  );
  await ui.submit();
  const savedContext = requests.find(({ path }) =>
    path.endsWith("/business-context"),
  )!;
  assert.equal(
    savedContext.body.expectations,
    "Grow my brand\n\nKeep this answer when I go back",
  );
});

test("agency setup requires a team size and saves the chosen workspace type", async (t) => {
  let saved: unknown;
  const ui = await setup(t, async (input, init) => {
    if (String(input).endsWith("/brands")) return Response.json([]);
    if (init?.method === "PUT") saved = JSON.parse(String(init.body));
    return Response.json({ profile: init?.method === "PUT" ? profile : null });
  });
  await ui.click(ui.find('input[value="agency"]'));
  await ui.click(ui.button("Continue"));
  await ui.fill('input[maxlength="120"]', "North Studio");
  assert.equal(ui.button("Continue").disabled, true);
  await ui.click(ui.find('input[value="6-10"]'));
  assert.equal(ui.button("Continue").disabled, false);
  await ui.submit();
  assert.deepEqual(saved, {
    workspaceType: "agency",
    workspaceName: "North Studio",
    agencySize: "6-10",
    complete: false,
  });
});

test("completed accounts reopen setup at the business step with saved answers and their existing brand", async (t) => {
  const writes: string[] = [];
  const ui = await setup(
    t,
    async (input, init) => {
      const path = new URL(String(input)).pathname;
      if (init?.method) writes.push(`${init.method} ${path}`);
      if (path.endsWith("/onboarding/profile"))
        return Response.json({
          profile: { ...profile, completedAt: "2026-10-18" },
        });
      if (path.endsWith("/brands")) return Response.json([brand]);
      if (path.endsWith("/business-context"))
        return Response.json({
          ...context,
          expectations: "Save time creating content\n\nCreate launch ads",
        });
      if (path.endsWith("/audience-suggestions"))
        return Response.json({ segments: ["Busy parents planning meals"] });
      throw new Error(`Unexpected request: ${path}`);
    },
    "restart=true",
  );
  assert.deepEqual(ui.redirects, []);
  assert.match(ui.find("h1").textContent!, /Let’s get to know your brand/);
  assert.equal(ui.container.querySelector("#onboarding-brand"), null);
  await ui.click(ui.button("Continue"));
  await ui.click(ui.button("Continue"));
  assert.equal(
    ui.find<HTMLInputElement>('input[value="Save time creating content"]')
      .checked,
    true,
  );
  await ui.click(ui.button("Continue"));
  assert.equal(
    ui.find<HTMLTextAreaElement>("textarea").value,
    "Create launch ads",
  );
  ui.find('button[aria-label="Add segment: Busy parents planning meals"]');
  assert.deepEqual(writes, [
    "POST /api/brands/brand-one/brain/business-context/audience-suggestions",
  ]);
});

test("reloading onboarding data preserves a finished scan and refreshes a replacement scan", async (t) => {
  let analysisId = "scan-one";
  let scanRequests = 0;
  const ui = await setup(
    t,
    async (input) => {
      const path = new URL(String(input)).pathname;
      if (path.endsWith("/onboarding/profile"))
        return Response.json({ profile });
      if (path.endsWith("/brands"))
        return Response.json([{ ...brand, analysisId }]);
      if (path.endsWith("/business-context")) return Response.json(context);
      if (path.includes("/site-analyses/")) {
        scanRequests++;
        return Response.json({
          id: analysisId,
          status:
            analysisId === "scan-one"
              ? "awaiting_competitor_confirmation"
              : "queued",
          progress: analysisId === "scan-one" ? 100 : 0,
        });
      }
      throw new Error(`Unexpected request: ${path}`);
    },
    "website=https://acme.test",
  );
  await ui.render("website=https://acme.test/reloaded");
  assert.match(ui.find("article").textContent!, /Ready/);
  assert.doesNotMatch(
    ui.find("article").textContent!,
    /Researching|Live progress/,
  );
  assert.equal(scanRequests, 1);

  analysisId = "scan-two";
  await ui.render("website=https://acme.test/new");
  assert.match(ui.find("article").textContent!, /Researching/);
  assert.equal(
    ui.find('[role="progressbar"]').getAttribute("aria-valuenow"),
    "0",
  );
  assert.equal(scanRequests, 2);
});

test("saved onboarding resumes at goals and waits for website research before finishing", async (t) => {
  let status = "scraping";
  const ui = await setup(t, async (input) => {
    const path = new URL(String(input)).pathname;
    if (path.endsWith("/onboarding/profile")) return Response.json({ profile });
    if (path.endsWith("/brands"))
      return Response.json([{ ...brand, analysisId: "scan-one" }]);
    if (path.endsWith("/business-context")) return Response.json(context);
    if (path.includes("/site-analyses/"))
      return Response.json({ id: "scan-one", status, progress: 50 });
    throw new Error(`Unexpected request: ${path}`);
  });
  assert.match(
    ui.find("h1").textContent!,
    /What do you want to achieve with Narrativee/,
  );
  await ui.click(ui.find('input[value="Grow my brand"]'));
  await ui.click(ui.button("Continue"));
  assert.match(ui.find("h1").textContent!, /Who are you creating for/);
  assert.equal(ui.button("Research in progress…").disabled, true);
  assert.equal(ui.find<HTMLTextAreaElement>("textarea").disabled, false);
  status = "awaiting_competitor_confirmation";
  await act(async () => new Promise((resolve) => setTimeout(resolve, 1950)));
  assert.equal(ui.button("Access Studio").disabled, false);
  await ui.click(ui.button("Back"));
  await ui.click(ui.button("Back"));
  assert.match(ui.find("h1").textContent!, /Connect your Meta ad account/);
  await ui.click(ui.button("Back"));
  await ui.click(ui.button("Back"));
  assert.equal(ui.find<HTMLInputElement>('input[value="6-10"]').checked, true);
  assert.equal(
    ui.find<HTMLInputElement>('input[maxlength="120"]').value,
    "North Studio",
  );
});

test("returning from Meta login resumes onboarding at the ad account step", async (t) => {
  const ui = await setup(
    t,
    async (input) => {
      const path = new URL(String(input)).pathname;
      if (path.endsWith("/onboarding/profile")) return Response.json({ profile });
      if (path.endsWith("/brands")) return Response.json([brand]);
      if (path.endsWith("/business-context")) return Response.json(context);
      throw new Error(`Unexpected request: ${path}`);
    },
    "meta=connected&brandId=brand-one",
  );
  assert.match(ui.find("h1").textContent!, /Connect your Meta ad account/);
  assert.match(ui.container.textContent!, /Meta connected/);
  await ui.click(ui.button("Continue"));
  assert.match(
    ui.find("h1").textContent!,
    /What do you want to achieve with Narrativee/,
  );
});
