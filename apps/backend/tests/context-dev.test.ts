import assert from "node:assert/strict";
import test from "node:test";
import { ContextDevClient, firecrawlBranding } from "../src/analysis/context-dev.client";
import { FirecrawlClient } from "../src/analysis/firecrawl.client";

test("context.dev brand and styleguide map to Firecrawl's branding shape", () => {
  const branding = firecrawlBranding(
    {
      brand: {
        colors: [{ hex: "#111111", source: "logo" }, { hex: "#635BFF", source: "site" }],
        logos: [{ url: "https://cdn/icon.png", type: "icon" }, { url: "https://cdn/logo.svg", type: "logo" }],
      },
    },
    {
      styleguide: {
        colors: { accent: "#FF0000", background: "#FFFFFF", text: "#000000" },
        typography: { headings: { h1: { fontFamily: "Inter" } }, p: { fontFamily: "Lora" } },
      },
    },
  );
  assert.deepEqual(branding, {
    colors: { primary: "#635BFF", accent: "#FF0000", background: "#FFFFFF", textPrimary: "#000000" },
    typography: { fontFamilies: { heading: "Inter", body: "Lora" } },
    logo: "https://cdn/logo.svg",
  });
});

test("homepage scrape uses context.dev first and maps its outputs", async (t) => {
  t.mock.method(globalThis, "fetch", async (input: string | URL) => {
    const url = String(input);
    if (url.endsWith("/web/scrape"))
      return Response.json({
        url: "https://shop.test/",
        markdown: { requested: true, success: true, data: "# Shop" },
        screenshot: { requested: true, success: true, data: "data:image/png;base64,AA" },
        parsed: { requested: true, success: true, data: [{ url: "https://shop.test/p/1" }, "https://shop.test/p/2"] },
        json: { requested: false, success: null, data: null },
        metadata: { title: "Shop" },
      });
    if (url.includes("/brand/retrieve")) return Response.json({ brand: { logos: [{ url: "https://cdn/l.svg", type: "logo" }] } });
    if (url.includes("/web/styleguide")) return Response.json({ message: "nope" }, { status: 500 });
    throw new Error(`unexpected ${url}`);
  });
  const client = new FirecrawlClient("unused", new ContextDevClient("key"));
  const document = await client.scrapeInitialHomepage("https://shop.test/");
  assert.equal(document.markdown, "# Shop");
  assert.deepEqual(document.links, ["https://shop.test/p/1", "https://shop.test/p/2"]);
  assert.equal(document.metadata?.title, "Shop");
  assert.equal((document.branding as { logo: string }).logo, "https://cdn/l.svg");
});

test("a failed context.dev scrape falls back to Firecrawl", async (t) => {
  t.mock.method(globalThis, "fetch", async (input: string | URL) => {
    const url = String(input);
    if (url.includes("api.firecrawl.dev"))
      return Response.json({ success: true, data: { markdown: "from firecrawl" } });
    if (url.endsWith("/web/scrape")) return Response.json({ message: "blocked" }, { status: 400 });
    return Response.json({});
  });
  t.mock.method(console, "warn", () => {});
  const client = new FirecrawlClient("key", new ContextDevClient("key"));
  const document = await client.scrapeInitialHomepage("https://shop.test/");
  assert.equal(document.markdown, "from firecrawl");
});
