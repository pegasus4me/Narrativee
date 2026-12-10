import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { getEnv } from "fabric/node";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime.js";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime.js";
import { LanguageContext } from "../app/components/providers/language-context";
import CampaignFolders from "../app/components/studio/CampaignFolders";
import {
  createStudioCampaign,
  createStudioProject,
  moveStudioProject,
  setStudioProjectProduct,
  setStudioProjectWorkflow,
} from "../lib/api/studio";

test("campaign requests preserve the selected folder and support moving projects out", async (t) => {
  const requests: { url: string; body: unknown }[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: unknown, init?: RequestInit) => {
      assert.equal(init?.credentials, "include");
      requests.push({ url: String(url), body: JSON.parse(String(init?.body)) });
      return Response.json({ id: "saved" });
    },
  );
  await createStudioCampaign("brand", "Summer launch", "sales");
  await createStudioProject("brand", "campaign");
  await moveStudioProject("project", "campaign");
  await moveStudioProject("project", null);
  await setStudioProjectWorkflow("project", true);
  await setStudioProjectProduct("project", "product");
  assert.deepEqual(
    requests.map((request) => request.body),
    [
      { brandId: "brand", title: "Summer launch", goal: "sales", context: {} },
      { brandId: "brand", campaignId: "campaign" },
      { campaignId: "campaign" },
      { campaignId: null },
      { workflowEnabled: true },
      { productId: "product" },
    ],
  );
  assert.match(requests[0]!.url, /\/studio\/projects\/campaigns$/);
  assert.match(requests[2]!.url, /\/studio\/projects\/project\/campaign$/);
  assert.match(requests[4]!.url, /\/studio\/projects\/project\/workflow$/);
  assert.match(requests[5]!.url, /\/studio\/projects\/project\/product$/);
});

test("the sidebar lists each campaign once, finds it by a round's title, and refreshes after changes", async (t) => {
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
  const campaigns = [
    {
      id: "summer",
      brandId: "brand",
      title: "Summer launch",
      createdAt: "2026-10-02T00:00:00.000Z",
    },
    {
      id: "winter",
      brandId: "brand",
      title: "Winter launch",
      createdAt: "2026-10-01T00:00:00.000Z",
    },
  ];
  const projects = [
    {
      id: "first",
      campaignId: "summer",
      title: "Beach ads",
      updatedAt: "2026-10-03T00:00:00.000Z",
      kind: "creation",
      workflowEnabled: false,
    },
    {
      id: "second",
      campaignId: "winter",
      title: "Snow ads",
      updatedAt: "2026-10-02T00:00:00.000Z",
      kind: "creation",
      workflowEnabled: false,
    },
    {
      id: "old",
      campaignId: null,
      title: "Existing project",
      updatedAt: "2026-10-01T00:00:00.000Z",
      kind: "discovery",
      workflowEnabled: false,
    },
  ];
  let fail = false;
  t.mock.method(
    globalThis,
    "fetch",
    async (input: unknown, init?: RequestInit) => {
      if (fail)
        return Response.json(
          { error: "Campaign service unavailable" },
          { status: 500 },
        );
      const url = String(input);
      if (init?.method === "PATCH" && url.includes("/workflow")) {
        const project = projects.find((item) => url.includes(item.id));
        assert.ok(project);
        project.workflowEnabled = JSON.parse(String(init.body)).workflowEnabled;
        return Response.json({
          id: project.id,
          workflowEnabled: project.workflowEnabled,
        });
      }
      if (init?.method === "POST" && url.endsWith("/studio/projects")) {
        projects.push({
          id: "new-file",
          campaignId: JSON.parse(String(init.body)).campaignId,
          title: "New creative",
          updatedAt: "2026-10-04T00:00:00.000Z",
          kind: "creation",
          workflowEnabled: false,
        });
        return Response.json({ id: "new-file" }, { status: 201 });
      }
      return Response.json(url.includes("/campaigns?") ? campaigns : projects);
    },
  );
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const router = {
    bfcacheId: "campaign-test",
    back() {},
    forward() {},
    refresh() {},
    hmrRefresh() {},
    push() {},
    replace() {},
    prefetch: async () => {},
  };
  async function render(query = "") {
    await act(async () =>
      root.render(
        <AppRouterContext.Provider value={router}>
          <PathnameContext.Provider value="/workspace/campaigns/summer">
            <LanguageContext.Provider
              value={{ language: "en", setLanguage() {}, t: (text) => text }}
            >
              <CampaignFolders brandId="brand" query={query} />
            </LanguageContext.Provider>
          </PathnameContext.Provider>
        </AppRouterContext.Provider>,
      ),
    );
  }
  try {
    await render();
    const rows = [...container.querySelectorAll("a")];
    // One row per campaign, linking to its session; rounds are not listed and unfiled projects are hidden.
    assert.deepEqual(
      rows.map((row) => [row.textContent, row.getAttribute("href")]),
      [
        ["Summer launch", "/workspace/campaigns/summer"],
        ["Winter launch", "/workspace/campaigns/winter"],
      ],
    );
    assert.equal(rows[0]!.getAttribute("aria-current"), "page");
    assert.equal(container.querySelector("details"), null);
    assert.equal(
      container.querySelector('[aria-label="Workflow active"]'),
      null,
    );
    projects[0]!.workflowEnabled = true;
    await act(async () =>
      window.dispatchEvent(new window.Event("studio-campaigns-changed")),
    );
    assert.ok(
      container.querySelector(
        'a[href="/workspace/campaigns/summer"] [aria-label="Workflow active"]',
      ),
    );
    // A round's title still finds its campaign.
    await render("snow");
    assert.deepEqual(
      [...container.querySelectorAll("a")].map((row) => row.textContent),
      ["Winter launch"],
    );
    await render("nothing matches");
    assert.match(container.textContent!, /No campaigns found/);
    fail = true;
    await act(async () =>
      window.dispatchEvent(new window.Event("studio-campaigns-changed")),
    );
    assert.match(
      container.querySelector('[role="alert"]')!.textContent!,
      /Campaign service unavailable/,
    );
    fail = false;
    await act(async () => container.querySelector("button")!.click());
    assert.equal(container.querySelector('[role="alert"]'), null);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
