import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import React, { act, useState } from "react";
import { getEnv } from "fabric/node";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime.js";
import {
  PathnameContext,
  SearchParamsContext,
} from "next/dist/shared/lib/hooks-client-context.shared-runtime.js";

test("refreshing the same login session preserves workspace drafts and does not recheck onboarding", async (t) => {
  const document = getEnv().document;
  const window = document.defaultView!;
  const globals = {
    window,
    document,
    location: window.location,
    navigator: window.navigator,
    HTMLElement: window.HTMLElement,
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

  const session = {
    user: { id: "user-one", email: "test@example.com", name: "Test" },
    session: { id: "session", userId: "user-one" },
  };
  let profileRequests = 0;
  t.mock.method(globalThis, "fetch", async (input: unknown) => {
    const url = String(input);
    if (url.includes("/get-session")) return Response.json(session);
    if (url.includes("/onboarding/profile")) {
      profileRequests++;
      return Response.json({ profile: { completedAt: "2026-10-15" } });
    }
    assert.ok(url.endsWith("/brands"), `Unexpected request: ${url}`);
    return Response.json([]);
  });

  // Resolve PostHog's packaged React entry in the Node test runner.
  const resolver = registerHooks({
    resolve(specifier, context, nextResolve) {
      return nextResolve(
        specifier === "posthog-js/react"
          ? "posthog-js/react/dist/umd/index.js"
          : specifier,
        context,
      );
    },
  });
  t.after(() => resolver.deregister());
  const { authClient } = await import("../lib/auth-client");
  const { BrandProvider } = await import(
    "../app/components/workspace/BrandProvider"
  );
  const { default: AuthGuard } = await import(
    "../app/components/commons/AuthGuard"
  );
  const { createRoot } = await import("react-dom/client");
  const sessionAtom = authClient.$store.atoms.session!;
  sessionAtom.set({
    ...sessionAtom.get(),
    data: session,
    isPending: false,
    isRefetching: false,
  });
  const redirects: string[] = [];
  const router = {
    bfcacheId: "workspace",
    back() {},
    forward() {},
    refresh() {},
    hmrRefresh() {},
    push() {},
    prefetch: async () => {},
    replace: (url: string) => redirects.push(url),
  };
  function Workspace() {
    const [draft, setDraft] = useState("");
    return (
      <button onClick={() => setDraft("Saved draft")}>{draft || "Edit"}</button>
    );
  }
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  async function renderWorkspace(pathname: string, query = "") {
    await act(async () => {
      root.render(
        <AppRouterContext.Provider value={router}>
          <PathnameContext.Provider value={pathname}>
            <SearchParamsContext.Provider value={new URLSearchParams(query)}>
              <BrandProvider>
                <AuthGuard>
                  <Workspace />
                </AuthGuard>
              </BrandProvider>
            </SearchParamsContext.Provider>
          </PathnameContext.Provider>
        </AppRouterContext.Provider>,
      );
    });
  }
  try {
    await renderWorkspace("/workspace/studio/project");
    await act(async () => container.querySelector("button")!.click());
    const button = container.querySelector("button");
    for (let refresh = 0; refresh < 3; refresh++) {
      await act(async () => {
        sessionAtom.set({
          ...sessionAtom.get(),
          data: structuredClone(session),
        });
      });
      assert.equal(container.querySelector("button"), button);
      assert.equal(button?.textContent, "Saved draft");
    }
    assert.equal(profileRequests, 1);
    assert.deepEqual(redirects, []);
    await renderWorkspace("/workspace/onboarding", "restart=true");
    assert.deepEqual(
      redirects,
      [],
      "Explicit restart bypasses the completed-onboarding redirect",
    );
    assert.equal(container.querySelector("button"), button);
    await renderWorkspace("/workspace/onboarding");
    assert.equal(
      redirects.at(-1),
      "/workspace/campaigns",
      "Ordinary completed onboarding still redirects",
    );
    await act(async () =>
      sessionAtom.set({ ...sessionAtom.get(), data: null }),
    );
    assert.equal(container.querySelector("button"), null);
    assert.match(redirects.at(-1)!, /^\/auth\/signin/);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    // The auth client unmounts its session store (and removes its tab-broadcast listener)
    // about one second after the last subscriber leaves, so keep window until then.
    await new Promise((resolve) => setTimeout(resolve, 1500));
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
