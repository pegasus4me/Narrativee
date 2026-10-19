import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import React, { act } from "react";
import { getEnv } from "fabric/node";
import { LanguageContext } from "../app/components/providers/language-context";

test("onboarding extracts saved titles, descriptions and photos, reports partial failures and can retry", async (t) => {
  // Use Next's named runtime Image export in the Node ESM runner.
  const resolver = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "next/image")
        return {
          url: `data:text/javascript,export { Image as default } from ${JSON.stringify(import.meta.resolve("next/dist/client/image-component.js"))}`,
          shortCircuit: true,
        };
      return nextResolve(specifier, context);
    },
  });
  t.after(() => resolver.deregister());
  const { default: OnboardingProducts } = await import(
    "../app/workspace/onboarding/OnboardingProducts"
  );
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
  // jsdom's resource loader supports data images, not browser object URLs.
  const photoDataUrl = document.createElement("canvas").toDataURL();
  t.mock.method(URL, "createObjectURL", () => photoDataUrl);
  t.mock.method(URL, "revokeObjectURL", () => {});
  let extracted = false;
  let fail = false;
  const busy: boolean[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = String(input);
      assert.equal(init?.credentials, "include");
      if (url.endsWith("/products/extract")) {
        assert.equal(init?.method, "POST");
        if (fail)
          return Response.json(
            { error: "Extraction unavailable" },
            { status: 503 },
          );
        extracted = true;
        return Response.json({
          imported: 1,
          photos: 1,
          warnings: ["One extra photo could not be imported"],
        });
      }
      if (url.endsWith("/brain/sync"))
        return Response.json({ imported: 0, warnings: [] });
      if (url.endsWith("/assets/photo-one"))
        return new Response(new Uint8Array([1, 2, 3]), {
          headers: { "Content-Type": "image/png" },
        });
      assert.match(url, /\/brands\/brand-one\/brain$/);
      return Response.json({
        items: [],
        products: extracted
          ? [
              {
                id: "product-one",
                name: "Orange soap",
                description: "Handmade orange soap",
              },
            ]
          : [],
        assets: extracted
          ? [
              {
                id: "photo-one",
                productId: "product-one",
                caption: "Orange soap",
                filename: "soap.png",
              },
            ]
          : [],
      });
    },
  );
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  try {
    await act(async () =>
      root.render(
        <LanguageContext.Provider
          value={{ language: "en", setLanguage() {}, t: (text) => text }}
        >
          <OnboardingProducts
            brandId="brand-one"
            website="https://acme.example/"
            onBusyChange={(value) => busy.push(value)}
          />
        </LanguageContext.Provider>,
      ),
    );
    const extract = [...container.querySelectorAll("button")].find(
      (button) => button.textContent?.trim() === "Extract products",
    )!;
    assert.ok(extract);
    assert.equal(extract.disabled, false);
    await act(async () => extract.click());
    assert.match(container.textContent!, /Orange soap/);
    assert.match(container.textContent!, /Handmade orange soap/);
    assert.match(
      container.textContent!,
      /One extra photo could not be imported/,
    );
    assert.ok(container.querySelector('img[alt="Orange soap"]'));
    assert.ok(busy.includes(true));
    assert.equal(busy.at(-1), false);
    fail = true;
    await act(async () => extract.click());
    assert.match(
      container.querySelector('[role="alert"]')!.textContent!,
      /Extraction unavailable/,
    );
    assert.match(
      container.textContent!,
      /Handmade orange soap/,
      "A failed retry preserves already saved products",
    );
    fail = false;
    await act(async () => extract.click());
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
