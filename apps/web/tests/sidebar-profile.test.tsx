import assert from "node:assert/strict";
import test from "node:test";
import React, { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getEnv } from "fabric/node";
import SidebarProfile from "../app/components/workspace/SidebarProfile";
import { LanguageContext } from "../app/components/providers/language-context";

const user = {
  name: "Test User",
  email: "profile@example.test",
  image: "https://example.test/avatar.png",
};

test("the sidebar profile is a larger accessible button and fits the collapsed rail", () => {
  const render = (collapsed: boolean) =>
    renderToStaticMarkup(
      <LanguageContext.Provider
        value={{ language: "en", setLanguage: () => {}, t: (text) => text }}
      >
        <SidebarProfile user={user} collapsed={collapsed} />
      </LanguageContext.Provider>,
    );
  const expanded = render(false);
  assert.match(expanded, /<button[^>]*aria-label="Open profile menu"/);
  assert.match(expanded, /size-11/);
  assert.match(expanded, /Test User/);
  assert.match(expanded, /profile@example.test/);
  const collapsed = render(true);
  assert.match(collapsed, /size-9/);
  assert.doesNotMatch(collapsed, /<span class="block truncate text-base/);
});

test("profile click opens the account menu and can close it again", async () => {
  const document = getEnv().document;
  const window = document.defaultView!;
  const globals = {
    window,
    document,
    navigator: window.navigator,
    HTMLElement: window.HTMLElement,
    ResizeObserver: class {
      observe() {}
      unobserve() {}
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
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  try {
    await act(async () =>
      root.render(
        <LanguageContext.Provider
          value={{ language: "en", setLanguage: () => {}, t: (text) => text }}
        >
          <SidebarProfile user={{ ...user, image: null }} collapsed={false} />
        </LanguageContext.Provider>,
      ),
    );
    const trigger = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Open profile menu"]',
    )!;
    await act(async () => trigger.click());
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    const panel = document.querySelector('[role="dialog"]')!;
    assert.ok(panel);
    assert.match(panel.textContent!, /Test User/);
    assert.match(panel.textContent!, /profile@example.test/);
    assert.match(panel.textContent!, /Manage plan/);
    assert.ok(
      [...panel.querySelectorAll("button")].some(
        (button) => button.textContent === "Log out",
      ),
    );
    assert.ok(panel.querySelector('select[aria-label="Language"]'));
    await act(async () => trigger.click());
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
  } finally {
    await act(async () => root.unmount());
    container.remove();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
