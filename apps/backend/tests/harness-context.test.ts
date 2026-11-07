import assert from "node:assert/strict";
import test from "node:test";
import {
  compactHarnessContext,
  compactToolResult,
  encodeResearchQuery,
  savedResearchEvidence,
} from "../src/studio/harness/harness.context";
import { initialState } from "../src/studio/harness/harness.schema";
import {
  researchDescriptor,
  TregClient,
} from "../src/studio/harness/treg.client";

const endpoint = {
  id: "exa.web.answer",
  method: "POST",
  capability: "web.answer",
  kind: "data",
  async: null,
  input: {},
  cost: { usd: 0.005 },
};

test("research discovery is compact and exposes only supported synchronous research tools", async () => {
  const client = new TregClient(async () =>
    Response.json({
      results: [
        {
          ...endpoint,
          summary: "Answer with citations",
          provider_metadata: "x".repeat(50_000),
        },
        {
          ...endpoint,
          id: "treg.web.search",
          kind: "routed",
          capability: "web.search",
        },
        {
          ...endpoint,
          id: "crawl4ai.web.extract.batch",
          capability: "web.extract.batch",
        },
        { ...endpoint, id: "ads.publish", capability: "ads.publish" },
        { ...endpoint, id: "web.extract.job", async: { poll: "job" } },
      ],
    }),
  );
  const result = await client.discover("web research");
  assert.deepEqual(
    result.results.map((item) => item.id),
    ["exa.web.answer", "treg.web.search", "crawl4ai.web.extract.batch"],
  );
  assert.ok(JSON.stringify(result).length < 2000);
  assert.throws(
    () => researchDescriptor({ ...endpoint, capability: "ads.publish" }),
    /outside/,
  );
});

test("Meta query arrays use JSON encoding and numeric query values become strings", () => {
  assert.deepEqual(
    encodeResearchQuery({
      ad_reached_countries: ["GB"],
      limit: 25,
      ad_active_status: "ACTIVE",
      unused: null,
    }),
    {
      ad_reached_countries: '["GB"]',
      limit: "25",
      ad_active_status: "ACTIVE",
    },
  );
  assert.throws(() => encodeResearchQuery([]), /JSON object/);
});

test("context recovery keeps evidence, receipts and spend without orphaned tool calls", () => {
  const state = initialState();
  const source = {
    url: "https://example.com/product",
    title: "Product evidence",
  };
  const receipt = JSON.stringify({
    data: { text: "x".repeat(100_000) },
    sources: [source],
    costMicro: 5000,
  });
  state.input = [
    { role: "user", content: "Campaign goal" },
    {
      type: "function_call",
      call_id: "research-1",
      name: "research",
      arguments: '{"endpoint":"perplexity.web.search"}',
    },
    { type: "function_call_output", call_id: "research-1", output: receipt },
  ];
  state.results["research-1"] = receipt;
  state.spentMicro = 5000;
  state.reservations = { "interrupted-1": 100000 };
  state.sources = [source];
  state.researchCalls = 2;
  state.adResearchAttempted = true;
  assert.equal(compactHarnessContext(state, "Sell meal packs"), true);
  assert.ok(JSON.stringify(state.input).length < 12000);
  assert.equal(state.input.length, 1);
  assert.match(JSON.stringify(state.input), /https:\/\/example.com\/product/);
  assert.equal(state.results["research-1"], receipt);
  assert.equal(savedResearchEvidence(state)[0]?.callId, "research-1");
  assert.equal(state.spentMicro, 5000);
  assert.equal(state.reservations["interrupted-1"], 100000);
  const compact = JSON.parse(compactToolResult(receipt));
  assert.deepEqual(compact.sources, [source]);
});

test("pending tool batches are left intact during context recovery", () => {
  const state = initialState();
  state.input = [{ role: "user", content: "x".repeat(100000) }];
  state.pending = [
    {
      type: "function_call",
      call_id: "pending",
      name: "research",
      arguments: "{}",
    },
  ];
  assert.equal(compactHarnessContext(state, "Campaign goal"), false);
  assert.equal(state.input.length, 1);
});

test("ad evidence needs an advertiser and creative content, not just an ID or search URL", async () => {
  const { researchAds } = await import("../src/studio/harness/treg.client");
  const ads = researchAds({
    searchResults: [
      { id: "123", url: "https://www.facebook.com/ads/library/?id=123" },
      {
        ad_archive_id: "456",
        page_name: "Competitor",
        snapshot: { body: { text: "A complete meal" } },
      },
    ],
  });
  assert.equal(ads.length, 1);
  assert.equal(ads[0]?.id, "456");
  assert.equal(ads[0]?.text, "A complete meal");
});

test("failed providers retain a sanitized diagnostic and never count as ad evidence", async () => {
  process.env.TREG_TOKEN = "test-token";
  const client = new TregClient(async () =>
    Response.json(
      { error: "missing binding", access_token: "private" },
      { status: 404 },
    ),
  );
  const result = await client.execute({
    endpoint: { ...endpoint, capability: "meta-ads.library.search" },
    query: {},
    body: {},
    runId: "run",
    callId: "call",
    userId: "owner",
    brandId: "brand",
    ceilingMicro: 10000,
  });
  assert.deepEqual(result.ads, []);
  assert.match(JSON.stringify(result.data), /missing binding/);
  assert.doesNotMatch(JSON.stringify(result.data), /private/);
});

test("compacted research leaves context room for the next turn", () => {
  const state = initialState();
  state.input = [{ role: "user", content: "x".repeat(70000) }];
  for (let i = 0; i < 8; i++)
    state.results[`research-${i}`] = JSON.stringify({
      data: { text: "Source detail ".repeat(6000) },
      sources: [{ url: `https://example.com/${i}`, title: "Source" }],
      request: {
        endpoint: "perplexity.web.search",
        query: { query: `competitor-${i}` },
      },
    });
  compactHarnessContext(state, "Sell meal packs");
  assert.ok(JSON.stringify(state.input).length < 25000);
  const context = JSON.parse(
    String((state.input[0] as { content: string }).content),
  );
  assert.equal(context.research[0].request.endpoint, "perplexity.web.search");
  assert.equal(compactHarnessContext(state, "Sell meal packs"), false);
});

test("a large saved snapshot is not re-compacted after every tool inspection", () => {
  const state = initialState();
  state.input = [
    {
      role: "user",
      content: JSON.stringify({
        continuation: "Continue saved research",
        research: [{ text: "x".repeat(41000) }],
      }),
    },
    {
      type: "function_call",
      call_id: "inspect",
      name: "inspect_tool",
      arguments: "{}",
    },
    {
      type: "function_call_output",
      call_id: "inspect",
      output: "inspected endpoint",
    },
  ];
  assert.equal(compactHarnessContext(state, "Campaign goal"), false);
  assert.equal(state.input.length, 3);
});

test("ads still awaiting a verdict survive condensing", () => {
  const state = initialState();
  state.input = [{ role: "user", content: "x".repeat(70000) }];
  state.results.search = JSON.stringify({
    ads: [
      {
        id: "42",
        advertiser: "AG1 by Athletic Greens",
        text: "One scoop of AG1 each morning",
        sourceUrl: "https://www.facebook.com/ads/library/?id=42",
        landingUrl: null,
        format: "DCO",
        media: [],
        active: true,
      },
    ],
  });
  compactHarnessContext(state, "Launch Daily Greens");
  const snapshot = JSON.parse(
    String((state.input[0] as { content: string }).content),
  );
  assert.deepEqual(snapshot.adsAwaitingVerdict, [
    {
      id: "42",
      advertiser: "AG1 by Athletic Greens",
      text: "One scoop of AG1 each morning",
      landingUrl: null,
      format: "DCO",
    },
  ]);
});

test("a long ad search result keeps every ad readable for its verdicts", () => {
  const ads = Array.from({ length: 20 }, (_, index) => ({
    id: String(100 + index),
    advertiser: "yfood",
    text: `Refeição completa ${index} `.repeat(40),
    sourceUrl: `https://www.facebook.com/ads/library/?id=${100 + index}`,
    landingUrl: null,
    format: null,
    media: [],
    active: true,
  }));
  const compacted = JSON.parse(compactToolResult(JSON.stringify({ ads })));
  assert.equal(compacted.ads.length, 20);
  assert.ok(compacted.ads.every(({ text }: { text: string }) => text.length <= 300));
});
